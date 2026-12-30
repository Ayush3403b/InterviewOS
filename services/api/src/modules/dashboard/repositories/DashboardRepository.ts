import { Types } from "mongoose";

import { InterviewSessionModel } from "../../interview-session/models/InterviewSessionModel";
import { McqAttemptModel } from "../../mcq-test/models/McqAttemptModel";
import { McqTestModel } from "../../mcq-test/models/McqTestModel";
import { McqAttemptStatus } from "../../mcq-test/types/mcq-test.types";
import { ProctoringSessionModel } from "../../proctoring/models/ProctoringSessionModel";
import {
  ProctoredSubjectType,
  ProctoringSessionStatus,
} from "../../proctoring/types/proctoring.types";
import { UserModel } from "../../users/models/UserModel";
import { UserStatus } from "../../users/types/user.types";

const RECENT_SUBMISSIONS = 5;
const NEW_USER_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

type Counts = Record<string, number>;

function toCounts(rows: { _id: string | null; count: number }[]): Counts {
  return Object.fromEntries(rows.map((row) => [row._id ?? "unknown", row.count]));
}

const countBy = (field: string) => ({
  $group: { _id: `$${field}`, count: { $sum: 1 } },
});

/**
 * Read-only totals that span several collections. Everything is counted
 * inside MongoDB, so a dashboard load stays cheap on a small server.
 */
export class DashboardRepository {
  /** Totals for the tests one recruiter (or faculty member) created. */
  async getRecruiterOverview(userId: string) {
    const tests = await McqTestModel.find({ createdBy: userId })
      .select("status")
      .lean();
    const testIds = tests.map((test) => test._id);

    const testsByStatus: Counts = {};
    for (const { status } of tests) {
      testsByStatus[status] = (testsByStatus[status] ?? 0) + 1;
    }

    const [[totals], recent, flaggedSubjectIds] = await Promise.all([
      McqAttemptModel.aggregate<{
        submitted: number;
        inProgress: number;
        scored: number;
        passed: number;
        averagePercentage: number | null;
      }>([
        { $match: { testId: { $in: testIds } } },
        {
          $group: {
            _id: null,
            submitted: {
              $sum: { $cond: [{ $eq: ["$status", McqAttemptStatus.SUBMITTED] }, 1, 0] },
            },
            inProgress: {
              $sum: { $cond: [{ $eq: ["$status", McqAttemptStatus.IN_PROGRESS] }, 1, 0] },
            },
            scored: { $sum: { $cond: [{ $ifNull: ["$result", false] }, 1, 0] } },
            passed: { $sum: { $cond: ["$result.passed", 1, 0] } },
            averagePercentage: { $avg: "$result.percentage" },
          },
        },
      ]),
      McqAttemptModel.find({
        testId: { $in: testIds },
        status: McqAttemptStatus.SUBMITTED,
      })
        .select("testId testTitle candidateId submittedAt result")
        .populate<{
          candidateId: { firstName: string; lastName: string } | null;
        }>("candidateId", "firstName lastName")
        .sort({ submittedAt: -1 })
        .limit(RECENT_SUBMISSIONS)
        .lean(),
      ProctoringSessionModel.distinct("subjectId", {
        status: ProctoringSessionStatus.FLAGGED,
        subjectType: ProctoredSubjectType.MCQ_ATTEMPT,
      }),
    ]);

    const flagged = await McqAttemptModel.countDocuments({
      _id: { $in: flaggedSubjectIds as Types.ObjectId[] },
      testId: { $in: testIds },
    });

    const scored = totals?.scored ?? 0;

    return {
      testsByStatus,
      submitted: totals?.submitted ?? 0,
      inProgress: totals?.inProgress ?? 0,
      /** Percentages, null until at least one attempt has a score. */
      passRate: scored ? Math.round(((totals?.passed ?? 0) / scored) * 100) : null,
      averageScore: scored ? Math.round(totals?.averagePercentage ?? 0) : null,
      flagged,
      recentSubmissions: recent.map((attempt) => ({
        id: attempt._id.toString(),
        testId: attempt.testId.toString(),
        testTitle: attempt.testTitle,
        candidateName: attempt.candidateId
          ? `${attempt.candidateId.firstName} ${attempt.candidateId.lastName}`.trim()
          : "Unknown candidate",
        submittedAt: attempt.submittedAt ?? null,
        percentage: attempt.result?.percentage ?? null,
        passed: attempt.result?.passed ?? null,
      })),
    };
  }

  /** Platform-wide totals for admins. */
  async getAdminOverview() {
    const newSince = new Date(Date.now() - NEW_USER_WINDOW_MS);

    const [
      usersByRole,
      suspendedUsers,
      newUsers,
      testsByStatus,
      submittedAttempts,
      interviewsByStatus,
      flaggedSessions,
    ] = await Promise.all([
      UserModel.aggregate([countBy("role")]),
      UserModel.countDocuments({ status: UserStatus.SUSPENDED }),
      UserModel.countDocuments({ createdAt: { $gte: newSince } }),
      McqTestModel.aggregate([countBy("status")]),
      McqAttemptModel.countDocuments({ status: McqAttemptStatus.SUBMITTED }),
      InterviewSessionModel.aggregate([countBy("status")]),
      ProctoringSessionModel.countDocuments({
        status: ProctoringSessionStatus.FLAGGED,
      }),
    ]);

    return {
      usersByRole: toCounts(usersByRole),
      suspendedUsers,
      newUsersThisWeek: newUsers,
      testsByStatus: toCounts(testsByStatus),
      submittedAttempts,
      interviewsByStatus: toCounts(interviewsByStatus),
      flaggedSessions,
    };
  }
}
