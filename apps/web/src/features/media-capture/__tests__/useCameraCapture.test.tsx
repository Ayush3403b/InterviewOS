import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useCameraCapture } from "../useCameraCapture";
import { useDeviceMonitoring } from "../../proctoring/useDeviceMonitoring";

class FakeTrack extends EventTarget {
  readyState = "live";
  kind: string;
  constructor(kind: string) {
    super();
    this.kind = kind;
  }
  stop() {
    this.readyState = "ended";
  }
  /** The browser ending the track by itself, e.g. on unplug. */
  unplug() {
    this.readyState = "ended";
    this.dispatchEvent(new Event("ended"));
  }
}

function fakeStream() {
  const video = new FakeTrack("video");
  const audio = new FakeTrack("audio");
  return {
    video,
    audio,
    getTracks: () => [video, audio],
    getVideoTracks: () => [video],
    getAudioTracks: () => [audio],
  };
}

const getUserMedia = vi.fn();
let mediaDevices: EventTarget & { getUserMedia: typeof getUserMedia };

beforeEach(() => {
  getUserMedia.mockReset();
  mediaDevices = Object.assign(new EventTarget(), { getUserMedia });
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: mediaDevices });
});

describe("useCameraCapture", () => {
  it("turns inactive when the camera is unplugged, then recovers when it's plugged back in", async () => {
    const first = fakeStream();
    const second = fakeStream();
    const onEvent = vi.fn();

    getUserMedia.mockResolvedValueOnce(first);
    const { result } = renderHook(() => {
      const camera = useCameraCapture();
      useDeviceMonitoring(camera.stream, camera.videoRef, onEvent);
      return camera;
    });

    await act(async () => expect(await result.current.start()).toBe(true));
    expect(result.current.active).toBe(true);

    getUserMedia.mockRejectedValueOnce(Object.assign(new Error("gone"), { name: "NotFoundError" }));
    act(() => first.video.unplug());

    await waitFor(() => expect(result.current.error).toMatch(/Reconnect it/));
    expect(result.current.active).toBe(false);
    expect(result.current.starting).toBe(false);
    expect(first.audio.readyState).toBe("ended");
    expect(onEvent).toHaveBeenCalledWith("camera_disconnected");

    getUserMedia.mockResolvedValueOnce(second);
    act(() => void mediaDevices.dispatchEvent(new Event("devicechange")));

    await waitFor(() => expect(result.current.active).toBe(true));
    expect(result.current.stream).toBe(second);
    expect(result.current.error).toBeNull();
    expect(onEvent).toHaveBeenCalledWith("camera_reconnected");
  });

  it("can be turned back on by hand after a loss", async () => {
    const first = fakeStream();
    getUserMedia.mockResolvedValueOnce(first);
    const { result } = renderHook(() => useCameraCapture());
    await act(async () => void (await result.current.start()));

    getUserMedia.mockRejectedValueOnce(new Error("gone"));
    act(() => first.video.unplug());
    await waitFor(() => expect(result.current.error).toBe("gone"));

    getUserMedia.mockResolvedValueOnce(fakeStream());
    await act(async () => expect(await result.current.start()).toBe(true));
    expect(result.current.active).toBe(true);
  });

  it("doesn't reconnect after a deliberate stop", async () => {
    getUserMedia.mockResolvedValueOnce(fakeStream());
    const { result } = renderHook(() => useCameraCapture());
    await act(async () => void (await result.current.start()));

    act(() => result.current.stop());
    act(() => void mediaDevices.dispatchEvent(new Event("devicechange")));

    expect(result.current.active).toBe(false);
    expect(getUserMedia).toHaveBeenCalledTimes(1);
  });

  it("releases a camera that opens after stop() was called", async () => {
    const late = fakeStream();
    let open!: (stream: unknown) => void;
    getUserMedia.mockReturnValueOnce(new Promise((resolve) => (open = resolve)));
    const { result } = renderHook(() => useCameraCapture());

    let started!: Promise<boolean>;
    act(() => void (started = result.current.start()));
    act(() => result.current.stop());
    open(late);

    await act(async () => expect(await started).toBe(false));
    expect(late.video.readyState).toBe("ended");
    expect(result.current.active).toBe(false);
  });
});
