import type { FacePosition, HeadPoseDirection } from "./types";

/**
 * Pure face-signal logic, kept free of React/MediaPipe so it can be
 * unit tested. `useFaceTracking` feeds it one observation per sample.
 *
 * Angles are in degrees. Positive yaw = towards the right edge of the
 * (unmirrored) camera image, positive pitch = up.
 */

export interface Point {
  x: number;
  y: number;
}

export interface FaceObservation {
  /** MediaPipe's 478-point mesh, normalised to 0-1. */
  landmarks: Point[];
  /** Column-major 4x4 facial transformation matrix. */
  matrix?: ArrayLike<number>;
  /** Blendshape name -> 0-1 score. */
  blendshapes?: Record<string, number>;
}

export interface FaceTrackingState {
  faceCount: number;
  faceVisible: boolean;
  /** How long the current look-away has lasted; 0 when on screen. */
  gazeAwayDurationMs: number;
  facePosition: FacePosition;
  headPose: HeadPoseDirection;
  /** How long both eyes have currently been closed; 0 when open. */
  eyesClosedDurationMs: number;
}

export interface Angles {
  yaw: number;
  pitch: number;
}

/*
 * Starting points, not measured constants - tune against real
 * sessions. Yaw allows for the edges of a wide monitor.
 */
const GAZE_YAW_LIMIT = 30;
const GAZE_UP_LIMIT = 20;
const GAZE_DOWN_LIMIT = 25;
const TURNED_AWAY_YAW = 45;
/** Approximate eye rotation represented by a blendshape score of 1. */
const EYE_YAW_RANGE = 30;
const EYE_PITCH_RANGE = 25;
const EYES_CLOSED_SCORE = 0.55;

/** A direction / a missing face must last this long to be reported. */
const HOLD_MS = 1500;

const CALIBRATION_SAMPLES = 10;
/** Only near-frontal samples calibrate, and only this far - so nobody
 *  can "calibrate" while looking at a phone or a second screen. */
const CALIBRATION_WINDOW: Angles = { yaw: 20, pitch: 25 };
const CALIBRATION_LIMIT: Angles = { yaw: 10, pitch: 15 };

const TOO_CLOSE_WIDTH_RATIO = 0.75;
const TOO_FAR_WIDTH_RATIO = 0.15;
const FRAME_EDGE_MARGIN = 0.03;

const DEGREES = 180 / Math.PI;

export function headAngles(matrix: ArrayLike<number>): Angles {
  // Third column = the direction the face is pointing (z is towards the camera).
  const x = matrix[8];
  const y = matrix[9];
  const z = matrix[10];

  return {
    yaw: Math.atan2(x, z) * DEGREES,
    pitch: Math.atan2(y, Math.hypot(x, z)) * DEGREES,
  };
}

export function eyeAngles(shapes: Record<string, number>): Angles {
  const score = (name: string) => shapes[name] ?? 0;

  // "Left"/"Right" are the subject's own; their left is the image's right.
  const towardsImageRight = (score("eyeLookOutLeft") + score("eyeLookInRight")) / 2;
  const towardsImageLeft = (score("eyeLookInLeft") + score("eyeLookOutRight")) / 2;
  const up = (score("eyeLookUpLeft") + score("eyeLookUpRight")) / 2;
  const down = (score("eyeLookDownLeft") + score("eyeLookDownRight")) / 2;

  return {
    yaw: (towardsImageRight - towardsImageLeft) * EYE_YAW_RANGE,
    pitch: (up - down) * EYE_PITCH_RANGE,
  };
}

export function areEyesClosed(shapes: Record<string, number>): boolean {
  return (
    Math.min(shapes.eyeBlinkLeft ?? 0, shapes.eyeBlinkRight ?? 0) > EYES_CLOSED_SCORE
  );
}

function bounds(landmarks: Point[]) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const point of landmarks) {
    minX = Math.min(minX, point.x);
    maxX = Math.max(maxX, point.x);
    minY = Math.min(minY, point.y);
    maxY = Math.max(maxY, point.y);
  }

  return { minX, maxX, minY, maxY, width: maxX - minX };
}

export function facePositionOf(landmarks: Point[]): FacePosition {
  const { minX, maxX, minY, maxY, width } = bounds(landmarks);

  if (width > TOO_CLOSE_WIDTH_RATIO) return "too_close";
  if (width < TOO_FAR_WIDTH_RATIO) return "too_far";
  if (
    minX < FRAME_EDGE_MARGIN ||
    maxX > 1 - FRAME_EDGE_MARGIN ||
    minY < FRAME_EDGE_MARGIN ||
    maxY > 1 - FRAME_EDGE_MARGIN
  ) {
    return "partially_visible";
  }
  return "in_frame";
}

export function directionOf({ yaw, pitch }: Angles): HeadPoseDirection {
  if (yaw > GAZE_YAW_LIMIT) return "right";
  if (yaw < -GAZE_YAW_LIMIT) return "left";
  if (pitch > GAZE_UP_LIMIT) return "up";
  if (pitch < -GAZE_DOWN_LIMIT) return "down";
  return "center";
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function clamp(value: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, value));
}

/**
 * Turns per-sample observations into stable signals:
 *  - gaze = head rotation + eye rotation, so a head turned slightly
 *    with the eyes still on the screen isn't "looking away"
 *  - calibrated to the candidate's own neutral pose (a camera above or
 *    beside the screen makes everyone look off-centre)
 *  - directions, extra faces and a missing face must persist, so one
 *    noisy sample never becomes a flag
 */
export class FaceSignalTracker {
  private calibration: Angles[] = [];
  private baseline: Angles = { yaw: 0, pitch: 0 };

  private missingSince: number | null = null;
  private awaySince: number | null = null;
  private eyesClosedSince: number | null = null;
  private direction: HeadPoseDirection = "center";
  private directionSince = 0;
  private previousCount = 0;
  private lastSeen: { position: FacePosition; yaw: number } | null = null;
  private lastState: FaceTrackingState | null = null;

  update(faces: FaceObservation[], now: number): FaceTrackingState {
    const state = faces.length === 0 ? this.onMissing(now) : this.onFace(faces, now);
    this.previousCount = faces.length;
    this.lastState = state;
    return state;
  }

  /** Forget running durations (camera stopped) but keep the calibration. */
  pause(): void {
    this.missingSince = null;
    this.awaySince = null;
    this.eyesClosedSince = null;
    this.direction = "center";
    this.previousCount = 0;
    this.lastState = null;
  }

  private onMissing(now: number): FaceTrackingState {
    this.missingSince ??= now;
    this.awaySince ??= now;
    this.eyesClosedSince = null;
    this.direction = "center";

    // Detectors drop the odd frame - keep the last state briefly.
    if (now - this.missingSince < HOLD_MS && this.lastState?.faceVisible) {
      return this.lastState;
    }

    let facePosition: FacePosition = "out_of_frame";
    let headPose: HeadPoseDirection = "center";

    if (this.lastSeen && this.lastSeen.position !== "partially_visible") {
      if (Math.abs(this.lastSeen.yaw) > TURNED_AWAY_YAW) {
        headPose = "behind";
      } else {
        // A centred, forward-facing face vanished: probably covered.
        facePosition = "covered";
      }
    }

    return {
      faceCount: 0,
      faceVisible: false,
      gazeAwayDurationMs: now - this.awaySince,
      facePosition,
      headPose,
      eyesClosedDurationMs: 0,
    };
  }

  private onFace(faces: FaceObservation[], now: number): FaceTrackingState {
    // The candidate is the largest face, not whichever came first.
    const face = faces.reduce((largest, candidate) =>
      bounds(candidate.landmarks).width > bounds(largest.landmarks).width
        ? candidate
        : largest
    );

    const head = face.matrix ? headAngles(face.matrix) : { yaw: 0, pitch: 0 };
    const closed = face.blendshapes ? areEyesClosed(face.blendshapes) : false;
    // Closed lids read as "looking down" - use the head alone then.
    const eyes =
      face.blendshapes && !closed ? eyeAngles(face.blendshapes) : { yaw: 0, pitch: 0 };
    const facePosition = facePositionOf(face.landmarks);

    const raw = { yaw: head.yaw + eyes.yaw, pitch: head.pitch + eyes.pitch };
    if (faces.length === 1 && facePosition === "in_frame" && !closed) {
      this.calibrate(raw);
    }

    const direction = directionOf({
      yaw: raw.yaw - this.baseline.yaw,
      pitch: raw.pitch - this.baseline.pitch,
    });

    if (direction !== this.direction) {
      this.direction = direction;
      this.directionSince = now;
    }

    this.missingSince = null;
    this.awaySince = direction === "center" ? null : (this.awaySince ?? now);
    this.eyesClosedSince = closed ? (this.eyesClosedSince ?? now) : null;
    this.lastSeen = { position: facePosition, yaw: head.yaw };

    const held = now - this.directionSince >= HOLD_MS;

    return {
      faceCount: this.previousCount > 1 ? faces.length : 1,
      faceVisible: true,
      gazeAwayDurationMs: this.awaySince === null ? 0 : now - this.awaySince,
      facePosition,
      headPose: held ? direction : "center",
      eyesClosedDurationMs:
        this.eyesClosedSince === null ? 0 : now - this.eyesClosedSince,
    };
  }

  private calibrate(raw: Angles): void {
    if (
      this.calibration.length >= CALIBRATION_SAMPLES ||
      Math.abs(raw.yaw) > CALIBRATION_WINDOW.yaw ||
      Math.abs(raw.pitch) > CALIBRATION_WINDOW.pitch
    ) {
      return;
    }

    this.calibration.push(raw);

    if (this.calibration.length === CALIBRATION_SAMPLES) {
      this.baseline = {
        yaw: clamp(median(this.calibration.map((a) => a.yaw)), CALIBRATION_LIMIT.yaw),
        pitch: clamp(median(this.calibration.map((a) => a.pitch)), CALIBRATION_LIMIT.pitch),
      };
    }
  }
}

/** Reports a label only once it's been seen in 2 of the last 4 samples. */
export class LabelConfirmer {
  private samples: string[][] = [];

  add(labels: string[]): string[] {
    this.samples = [...this.samples, [...new Set(labels)]].slice(-4);

    const counts = new Map<string, number>();
    for (const label of this.samples.flat()) {
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }

    return [...counts].filter(([, count]) => count >= 2).map(([label]) => label);
  }

  reset(): void {
    this.samples = [];
  }
}
