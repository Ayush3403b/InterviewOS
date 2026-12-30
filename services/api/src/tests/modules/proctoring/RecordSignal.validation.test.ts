import { describe, expect, it } from "vitest";

import { RuleBasedProctoringAgent } from "../../../agents/proctoring/RuleBasedProctoringAgent";
import {
  ProctoredSubjectType,
  ProctoringFlagType,
} from "../../../modules/proctoring/types/proctoring.types";
import { SocketSignalSchema } from "../../../modules/proctoring/validations/RecordSignal.validation";
import { StartProctoringSessionSchema } from "../../../modules/proctoring/validations/StartProctoringSession.validation";

const FRAME = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
const subject = { subjectType: ProctoredSubjectType.MCQ_ATTEMPT, subjectId: "attempt-1" };

describe("proctoring signal validation", () => {

  it("carries an identity mismatch and its snapshot through to a flag", async () => {

    const signal = SocketSignalSchema.parse({
      ...subject,
      identityMismatch: true,
      identityConfidence: 0.8,
      frameBase64: FRAME,
    });

    const { flags } = await new RuleBasedProctoringAgent().analyze({
      ...signal,
      candidateId: "cand-1",
      timestamp: new Date(),
    });

    expect(flags).toEqual([
      expect.objectContaining({
        type: ProctoringFlagType.IDENTITY_MISMATCH,
        confidence: 0.8,
        cameraFrame: FRAME,
      }),
    ]);

  });

  it.each(["https://evil.example/track.png", "data:text/html;base64,PGI+", "data:image/svg+xml;base64,PHN2Zz4="])(
    "rejects %s as a picture",
    (picture) => {
      expect(SocketSignalSchema.safeParse({ ...subject, frameBase64: picture }).success).toBe(false);
      expect(
        StartProctoringSessionSchema.safeParse({ ...subject, referenceFrame: picture }).success
      ).toBe(false);
    }
  );

});
