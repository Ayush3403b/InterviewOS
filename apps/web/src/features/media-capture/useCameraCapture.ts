import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";

export interface CameraCaptureState {
  active: boolean;
  error: string | null;
  starting: boolean;
}

export interface UseCameraCaptureResult extends CameraCaptureState {
  videoRef: RefObject<HTMLVideoElement | null>;
  /** Exposed so callers can pass it to useProctoring's device monitoring. */
  stream: MediaStream | null;
  /** Resolves to whether the camera is running. */
  start: () => Promise<boolean>;
  stop: () => void;
}

function describeError(error: unknown): string {
  switch ((error as { name?: string } | null)?.name) {
    case "NotFoundError":
      return "No camera or microphone found. Reconnect it and try again.";
    case "NotAllowedError":
      return "Camera/microphone access is blocked. Allow it in your browser and try again.";
    case "NotReadableError":
      return "Your camera or microphone is in use by another app. Close it and try again.";
    default:
      return error instanceof Error && error.message
        ? error.message
        : "Could not access camera/microphone.";
  }
}

/**
 * Owns the actual `getUserMedia` call and the resulting <video>
 * element. The returned `videoRef` can be passed straight into
 * `useProctoring` so face-tracking runs on the same stream.
 *
 * If a device is unplugged (or its permission revoked) mid-session the
 * dead stream is dropped, so `active` turns false and `start` works
 * again. It also reconnects by itself, right away if another device is
 * available and otherwise when one is plugged back in.
 *
 * Doesn't know anything about proctoring/telemetry - callers decide
 * what to do with `start`/`stop` (e.g. call proctoring's `sendSignal`
 * with `{ cameraState: "started" }`).
 */
export function useCameraCapture(): UseCameraCaptureResult {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const pendingRef = useRef<Promise<boolean> | null>(null);

  const [active, setActive] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  /** A device disappeared, as opposed to the user stopping the camera. */
  const [lost, setLost] = useState(false);

  const release = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setStream(null);

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setActive(false);
  }, []);

  const start = useCallback((): Promise<boolean> => {
    if (streamRef.current) {
      return Promise.resolve(true);
    }
    if (pendingRef.current) {
      return pendingRef.current;
    }

    setStarting(true);
    setError(null);

    const attempt: Promise<boolean> = navigator.mediaDevices
      .getUserMedia({ video: true, audio: true })
      .then(
        (nextStream) => {
          // stop() was called while the browser was still opening it.
          if (pendingRef.current !== attempt) {
            nextStream.getTracks().forEach((track) => track.stop());
            return false;
          }

          pendingRef.current = null;
          streamRef.current = nextStream;

          for (const track of nextStream.getTracks()) {
            // Only fires for involuntary ends, never for track.stop().
            track.addEventListener("ended", () => {
              if (streamRef.current !== nextStream) return;
              release();
              setLost(true);
            });
          }

          if (videoRef.current) {
            videoRef.current.srcObject = nextStream;
          }

          setStream(nextStream);
          setActive(true);
          setLost(false);
          setStarting(false);
          return true;
        },
        (err: unknown) => {
          if (pendingRef.current === attempt) {
            pendingRef.current = null;
            setError(describeError(err));
            setStarting(false);
          }
          return false;
        }
      );

    pendingRef.current = attempt;
    return attempt;
  }, [release]);

  const stop = useCallback(() => {
    pendingRef.current = null;
    setStarting(false);
    setLost(false);
    release();
  }, [release]);

  useEffect(() => {
    if (!lost) {
      return;
    }

    const reconnect = () => void start();
    const timeoutId = setTimeout(reconnect, 0);
    navigator.mediaDevices.addEventListener?.("devicechange", reconnect);

    return () => {
      clearTimeout(timeoutId);
      navigator.mediaDevices.removeEventListener?.("devicechange", reconnect);
    };
  }, [lost, start]);

  return { videoRef, stream, active, starting, error, start, stop };
}
