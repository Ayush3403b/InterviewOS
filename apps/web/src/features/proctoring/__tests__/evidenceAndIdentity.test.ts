import { describe, expect, it } from "vitest";

import { EVIDENCE_COOLDOWN_MS, evidenceReasons, EvidenceThrottle } from "../evidence";
import { descriptorDistance, IdentityMatcher } from "../identity";

describe("evidence snapshots", () => {
  it("wants no picture for a clean signal or a minor one", () => {
    expect(evidenceReasons({ faceVisible: true, faceCount: 1, tabFocused: true })).toEqual([]);
    expect(evidenceReasons({ headPose: "left", gazeAwayDurationMs: 3000 })).toEqual([]);
  });

  it("wants one for serious conditions", () => {
    expect(
      evidenceReasons({ faceCount: 2, objectsDetected: ["cell phone"], identityMismatch: true })
    ).toEqual(["multiple_faces", "identity", "object:cell phone"]);
  });

  it("photographs an ongoing violation once per cooldown, but a new one immediately", () => {
    const throttle = new EvidenceThrottle();
    expect(throttle.isDue([], 0)).toBe(false);
    expect(throttle.isDue(["tab"], 0)).toBe(true);
    throttle.markCaptured(["tab"], 0);
    expect(throttle.isDue(["tab"], 3000)).toBe(false);
    expect(throttle.isDue(["tab", "object:book"], 3000)).toBe(true);
    expect(throttle.isDue(["tab"], EVIDENCE_COOLDOWN_MS)).toBe(true);
  });
});

describe("IdentityMatcher", () => {
  it("measures euclidean distance", () => {
    expect(descriptorDistance([0, 0], [3, 4])).toBe(5);
  });

  it("reports only after several mismatches in a row", () => {
    const matcher = new IdentityMatcher();
    expect(matcher.add(0.8)).toBeNull();
    expect(matcher.add(0.8)).toBeNull();
    expect(matcher.add(0.4)).toBeNull();
    expect(matcher.add(0.8)).toBeNull();
    expect(matcher.add(0.8)).toBeNull();
    expect(matcher.add(0.8)).toBeCloseTo(0.8);
  });
});
