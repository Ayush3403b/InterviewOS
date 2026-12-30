import { describe, expect, it } from "vitest";

import { FaceSignalTracker, headAngles, LabelConfirmer } from "../faceMetrics";
import type { FaceObservation } from "../faceMetrics";

const STEP = 500;

/** Column-major rotation for a face turned by the given degrees. */
function matrixFor(yaw: number, pitch = 0): number[] {
  const y = (yaw * Math.PI) / 180;
  const p = (pitch * Math.PI) / 180;
  const matrix = new Array<number>(16).fill(0);
  matrix[8] = Math.sin(y) * Math.cos(p);
  matrix[9] = Math.sin(p);
  matrix[10] = Math.cos(y) * Math.cos(p);
  return matrix;
}

function face({ yaw = 0, pitch = 0, shapes = {}, x = 0.35, width = 0.3 } = {}): FaceObservation {
  return {
    landmarks: [
      { x, y: 0.3 },
      { x: x + width, y: 0.7 },
    ],
    matrix: matrixFor(yaw, pitch),
    blendshapes: shapes,
  };
}

/** Feeds the same sample repeatedly and returns the final state. */
function hold(tracker: FaceSignalTracker, faces: FaceObservation[], from: number, ms: number) {
  let state = tracker.update(faces, from);
  for (let t = from + STEP; t <= from + ms; t += STEP) state = tracker.update(faces, t);
  return state;
}

describe("headAngles", () => {
  it("recovers yaw and pitch", () => {
    const angles = headAngles(matrixFor(35, -15));
    expect(angles.yaw).toBeCloseTo(35);
    expect(angles.pitch).toBeCloseTo(-15);
  });
});

describe("FaceSignalTracker", () => {
  it("reports nothing unusual for someone facing the screen", () => {
    expect(hold(new FaceSignalTracker(), [face()], 0, 5000)).toEqual({
      faceCount: 1,
      faceVisible: true,
      gazeAwayDurationMs: 0,
      facePosition: "in_frame",
      headPose: "center",
      eyesClosedDurationMs: 0,
    });
  });

  it("keeps counting a long look-away past the server's 5 second limit", () => {
    const tracker = new FaceSignalTracker();
    hold(tracker, [face()], 0, 5000);
    const state = hold(tracker, [face({ yaw: 45 })], 10_000, 6000);
    expect(state.headPose).toBe("right");
    expect(state.gazeAwayDurationMs).toBe(6000);
  });

  it("ignores a quick glance", () => {
    const tracker = new FaceSignalTracker();
    hold(tracker, [face()], 0, 5000);
    expect(hold(tracker, [face({ yaw: 45 })], 5500, 500).headPose).toBe("center");
    expect(tracker.update([face()], 6500).gazeAwayDurationMs).toBe(0);
  });

  it("catches eyes looking away while the head barely turns", () => {
    const shapes = { eyeLookOutLeft: 0.9, eyeLookInRight: 0.9 };
    const state = hold(new FaceSignalTracker(), [face({ yaw: 15, shapes })], 0, 2000);
    expect(state.headPose).toBe("right");
  });

  it("allows a turned head when the eyes stay on the screen", () => {
    const shapes = { eyeLookInLeft: 0.8, eyeLookOutRight: 0.8 };
    const state = hold(new FaceSignalTracker(), [face({ yaw: 35, shapes })], 0, 4000);
    expect(state.headPose).toBe("center");
    expect(state.gazeAwayDurationMs).toBe(0);
  });

  it("calibrates to a camera above the screen, within limits", () => {
    const tracker = new FaceSignalTracker();
    hold(tracker, [face({ pitch: -14 })], 0, 5000);
    // 14 degrees down is now neutral, so 30 is only 16 away from it.
    expect(hold(tracker, [face({ pitch: -30 })], 6000, 3000).headPose).toBe("center");
    expect(hold(tracker, [face({ pitch: -50 })], 10_000, 3000).headPose).toBe("down");
  });

  it("can't be calibrated to someone staring off screen", () => {
    expect(hold(new FaceSignalTracker(), [face({ yaw: 40 })], 0, 10_000).headPose).toBe("right");
  });

  it("times closed eyes, and resets when they open", () => {
    const tracker = new FaceSignalTracker();
    const closed = face({ shapes: { eyeBlinkLeft: 0.9, eyeBlinkRight: 0.9 } });
    expect(hold(tracker, [closed], 0, 5000).eyesClosedDurationMs).toBe(5000);
    expect(tracker.update([face()], 5500).eyesClosedDurationMs).toBe(0);
  });

  it("rides out a dropped frame but reports a face that stays gone", () => {
    const tracker = new FaceSignalTracker();
    hold(tracker, [face()], 0, 2000);
    expect(tracker.update([], 2500).faceVisible).toBe(true);
    expect(hold(tracker, [], 3000, 1500)).toMatchObject({
      faceVisible: false,
      facePosition: "covered",
    });
  });

  it("needs two samples before reporting a second person", () => {
    const tracker = new FaceSignalTracker();
    const other = face({ x: 0.05, width: 0.16 });
    hold(tracker, [face()], 0, 1000);
    expect(tracker.update([other, face()], 1500).faceCount).toBe(1);
    const state = tracker.update([other, face()], 2000);
    expect(state.faceCount).toBe(2);
    expect(state.facePosition).toBe("in_frame");
  });
});

describe("LabelConfirmer", () => {
  it("needs a second sighting, and forgets old ones", () => {
    const confirmer = new LabelConfirmer();
    expect(confirmer.add(["cell phone"])).toEqual([]);
    expect(confirmer.add([])).toEqual([]);
    expect(confirmer.add(["cell phone"])).toEqual(["cell phone"]);
    confirmer.add([]);
    confirmer.add([]);
    expect(confirmer.add([])).toEqual([]);
  });

  it("doesn't count two boxes in one sample as two sightings", () => {
    expect(new LabelConfirmer().add(["book", "book"])).toEqual([]);
  });
});
