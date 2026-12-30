import type { BrowserEvent, ProctoringSignal } from "./types";

/** At most one snapshot per kind of violation in this window. */
export const EVIDENCE_COOLDOWN_MS = 30_000;

const EVIDENCE_BROWSER_EVENTS: BrowserEvent[] = [
  "fullscreen_exited",
  "devtools_opened",
  "copy_attempt",
  "paste_attempt",
];

/**
 * Which conditions in a signal deserve a picture. Mirrors the MEDIUM+
 * rules in the backend's RuleBasedProctoringAgent, which only keeps
 * frames on flags of that severity.
 */
export function evidenceReasons(signal: Partial<ProctoringSignal>): string[] {
  const reasons: string[] = [];

  if (signal.faceVisible === false) reasons.push("no_face");
  if ((signal.faceCount ?? 0) > 1) reasons.push("multiple_faces");
  if (signal.personCountEvent === "stranger_entered") reasons.push("stranger");
  if (signal.identityMismatch) reasons.push("identity");
  if (signal.headPose === "behind") reasons.push("turned_away");
  if ((signal.gazeAwayDurationMs ?? 0) > 5000) reasons.push("looking_away");
  if ((signal.eyesClosedDurationMs ?? 0) > 4000) reasons.push("eyes_closed");
  if (signal.tabFocused === false) reasons.push("tab");
  if (signal.multipleVoicesDetected) reasons.push("voices");
  if (signal.deviceEvent === "webcam_freeze") reasons.push("freeze");
  for (const label of signal.objectsDetected ?? []) reasons.push(`object:${label}`);
  if (signal.browserEvent && EVIDENCE_BROWSER_EVENTS.includes(signal.browserEvent)) {
    reasons.push(signal.browserEvent);
  }

  return reasons;
}

/** Decides when to take a snapshot, so a long violation isn't photographed every tick. */
export class EvidenceThrottle {
  private lastCapture = new Map<string, number>();

  isDue(reasons: string[], now: number): boolean {
    return reasons.some(
      (reason) => now - (this.lastCapture.get(reason) ?? -Infinity) >= EVIDENCE_COOLDOWN_MS
    );
  }

  markCaptured(reasons: string[], now: number): void {
    for (const reason of reasons) this.lastCapture.set(reason, now);
  }
}

/** Current video frame as a JPEG data URL, or null if there's no picture. */
export function captureFrame(
  video: HTMLVideoElement | null | undefined,
  maxWidth: number,
  quality: number
): string | null {
  if (!video || video.readyState < 2 || !video.videoWidth) {
    return null;
  }

  try {
    const scale = Math.min(1, maxWidth / video.videoWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);

    const context = canvas.getContext("2d");
    if (!context) return null;

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", quality);
  } catch {
    return null;
  }
}

/** Evidence snapshot: small (~10-20 KB) but recognisable. */
export function captureEvidenceFrame(video: HTMLVideoElement | null | undefined) {
  return captureFrame(video, 400, 0.6);
}

/** The checklist's baseline photo - larger, since faces are compared against it. */
export function captureReferenceFrame(video: HTMLVideoElement | null | undefined) {
  return captureFrame(video, 640, 0.8);
}
