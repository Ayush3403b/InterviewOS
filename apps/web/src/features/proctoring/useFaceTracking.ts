import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import type { FaceLandmarkerResult } from "@mediapipe/tasks-vision";

import { FaceSignalTracker } from "./faceMetrics";
import type { FaceObservation, FaceTrackingState } from "./faceMetrics";
import { getFaceLandmarker } from "./visionModels";

const SAMPLE_INTERVAL_MS = 500;

export interface FaceTrackingSnapshot extends FaceTrackingState {
  /** True only while the model is loaded *and* video is arriving. */
  ready: boolean;
}

function toObservations(result: FaceLandmarkerResult): FaceObservation[] {
  return result.faceLandmarks.map((landmarks, index) => ({
    landmarks,
    matrix: result.facialTransformationMatrixes[index]?.data,
    blendshapes: result.faceBlendshapes[index]
      ? Object.fromEntries(
          result.faceBlendshapes[index].categories.map(({ categoryName, score }) => [
            categoryName,
            score,
          ])
        )
      : undefined,
  }));
}

function hasLiveVideo(video: HTMLVideoElement | null): video is HTMLVideoElement {
  if (!video || video.readyState < 2) return false;
  const stream = video.srcObject;
  // An unplugged camera leaves its last frame on the element.
  return (
    !(stream instanceof MediaStream) ||
    stream.getVideoTracks().some((track) => track.readyState === "live")
  );
}

/**
 * Continuously samples a <video> element for face count, position,
 * gaze (head + eyes) and eye closure using an on-device MediaPipe
 * model - see faceMetrics.ts for how samples become signals.
 *
 * If the model fails to load, or the camera stops, this degrades to
 * `{ ready: false }` rather than throwing or repeating stale values.
 */
export function useFaceTracking(
  videoRef: RefObject<HTMLVideoElement | null> | undefined,
  options?: { wasmBase?: string; modelAssetPath?: string }
) {
  const snapshotRef = useRef<FaceTrackingSnapshot>({
    faceCount: 0,
    faceVisible: false,
    gazeAwayDurationMs: 0,
    facePosition: "out_of_frame",
    headPose: "center",
    eyesClosedDurationMs: 0,
    ready: false,
  });

  useEffect(() => {
    if (!videoRef) {
      return;
    }

    let cancelled = false;
    let intervalId: ReturnType<typeof setInterval> | undefined;
    const tracker = new FaceSignalTracker();

    getFaceLandmarker(options?.wasmBase, options?.modelAssetPath)
      .then((landmarker) => {
        if (cancelled) {
          return;
        }

        intervalId = setInterval(() => {
          const video = videoRef.current;

          if (!hasLiveVideo(video)) {
            tracker.pause();
            snapshotRef.current = { ...snapshotRef.current, ready: false };
            return;
          }

          const now = performance.now();
          const result = landmarker.detectForVideo(video, now);
          snapshotRef.current = {
            ...tracker.update(toObservations(result), now),
            ready: true,
          };
        }, SAMPLE_INTERVAL_MS);
      })
      .catch((error) => {
        // Graceful degradation - continuous tracking continues with
        // tab-focus/screen-share signals only.
        console.warn(
          "[proctoring] face tracking unavailable, continuing without it:",
          error
        );
      });

    return () => {
      cancelled = true;
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
    // Runs once: videoRef is a stable ref object, and the interval
    // above re-checks videoRef.current on every tick rather than
    // relying on this effect to re-fire when the element attaches.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { snapshotRef };
}
