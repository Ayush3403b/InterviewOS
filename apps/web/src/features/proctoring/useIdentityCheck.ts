import { useEffect, useEffectEvent } from "react";
import type { RefObject } from "react";

import {
  describeFaces,
  describeFacesInDataUrl,
  descriptorDistance,
  IdentityMatcher,
  MATCH_DISTANCE,
} from "./identity";
import type { FaceTrackingSnapshot } from "./useFaceTracking";

/** A check can pause the page for up to a second on a slow laptop, so
 *  they're rare while things look fine and quick once in doubt. */
const CHECK_INTERVAL_MS = 30_000;
const RECHECK_INTERVAL_MS = 5_000;

interface UseIdentityCheckOptions {
  videoRef: RefObject<HTMLVideoElement | null> | undefined;
  /** Latest face-tracking result - only good, frontal frames are compared. */
  faceRef: RefObject<FaceTrackingSnapshot>;
  /** The session's baseline photo; nothing runs until it's known. */
  referenceFrame: string | null;
  onMismatch: (confidence: number) => void;
}

/**
 * Periodically compares the person on camera with the baseline photo,
 * on-device. Only the verdict is reported. A person with a similar face
 * can pass and poor lighting can fail, so treat it as a prompt for
 * human review, not proof.
 */
export function useIdentityCheck({
  videoRef,
  faceRef,
  referenceFrame,
  onMismatch,
}: UseIdentityCheckOptions) {
  const reportMismatch = useEffectEvent(onMismatch);

  useEffect(() => {
    if (!videoRef || !referenceFrame) {
      return;
    }

    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const matcher = new IdentityMatcher();

    /** Returns how long to wait before the next check. */
    const check = async (reference: Float32Array): Promise<number> => {
      const video = videoRef.current;
      const face = faceRef.current;

      if (
        !video ||
        !face.ready ||
        face.faceCount !== 1 ||
        !face.faceVisible ||
        face.facePosition !== "in_frame" ||
        face.gazeAwayDurationMs > 0
      ) {
        return RECHECK_INTERVAL_MS;
      }

      try {
        const faces = await describeFaces(video);
        if (cancelled || faces.length !== 1) return RECHECK_INTERVAL_MS;

        const distance = descriptorDistance(reference, faces[0]);
        const confidence = matcher.add(distance);
        if (confidence !== null) reportMismatch(confidence);

        // Once reported, go back to the slow pace rather than repeating it.
        return distance > MATCH_DISTANCE && confidence === null
          ? RECHECK_INTERVAL_MS
          : CHECK_INTERVAL_MS;
      } catch (error) {
        console.warn("[proctoring] identity check failed:", error);
        return CHECK_INTERVAL_MS;
      }
    };

    const run = async (reference: Float32Array) => {
      const wait = await check(reference);
      if (!cancelled) timeoutId = setTimeout(() => void run(reference), wait);
    };

    describeFacesInDataUrl(referenceFrame)
      .then((faces) => {
        if (cancelled) return;
        if (faces.length !== 1) {
          console.warn("[proctoring] no single face in the baseline photo; identity check is off.");
          return;
        }
        void run(faces[0]);
      })
      .catch((error) => {
        console.warn("[proctoring] identity check unavailable:", error);
      });

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [videoRef, faceRef, referenceFrame]);
}
