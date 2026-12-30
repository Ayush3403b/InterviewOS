import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ClipboardList, Inbox, Percent, Plus, ShieldAlert } from "lucide-react";

import { AppLayout } from "../layouts/AppLayout";
import { useAuthStore } from "../features/auth/store";
import { StatCard, useRecruiterOverview } from "../features/dashboard";
import {
  CreateTestModal,
  TestStatusBadge,
  formatDateTime,
  useMyTests,
} from "../features/mcq-test";
import { getApiErrorMessage } from "../lib/apiClient";

const RECENT_TESTS = 5;

export default function RecruiterDashboardPage() {
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();
  const overview = useRecruiterOverview();
  const tests = useMyTests();
  const [creating, setCreating] = useState(false);

  const data = overview.data;
  const show = (value: number | null | undefined, suffix = "") =>
    value == null ? "—" : `${value}${suffix}`;

  return (
    <AppLayout>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">
            Welcome, {user?.firstName ?? "there"}
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            Your tests and how candidates are doing on them.
          </p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-signal px-4 py-2.5 text-sm font-semibold text-white hover:bg-signal-strong"
        >
          <Plus className="h-4 w-4" /> New test
        </button>
      </div>

      {overview.isError && (
        <p className="mt-6 rounded-lg bg-danger/5 px-3.5 py-2.5 text-sm text-danger">
          {getApiErrorMessage(overview.error)}
        </p>
      )}

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Live tests"
          value={show(data && (data.testsByStatus.PUBLISHED ?? 0))}
          hint={data && `${data.testsByStatus.DRAFT ?? 0} in draft`}
          icon={<ClipboardList className="h-4 w-4" />}
        />
        <StatCard
          label="Submissions"
          value={show(data?.submitted)}
          hint={data && `${data.inProgress} in progress`}
          icon={<Inbox className="h-4 w-4" />}
        />
        <StatCard
          label="Pass rate"
          value={show(data?.passRate, "%")}
          hint={data && `Average score ${show(data.averageScore, "%")}`}
          icon={<Percent className="h-4 w-4" />}
        />
        <StatCard
          label="Flagged"
          value={show(data?.flagged)}
          hint="Attempts on your tests"
          icon={<ShieldAlert className="h-4 w-4" />}
        />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section className="min-w-0">
          <h2 className="font-display text-base font-semibold text-ink">
            Latest submissions
          </h2>
          <div className="mt-3 space-y-2">
            {data?.recentSubmissions.length === 0 && (
              <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-ink-soft">
                Nobody has submitted yet. Publish a test and share its code.
              </p>
            )}
            {data?.recentSubmissions.map((attempt) => (
              <Link
                key={attempt.id}
                to={`/app/tests/${attempt.testId}/results/${attempt.id}`}
                className="flex items-center justify-between gap-4 rounded-xl border border-line bg-panel px-4 py-3 hover:border-signal/40"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">
                    {attempt.candidateName}
                  </p>
                  <p className="truncate text-xs text-ink-soft">
                    {attempt.testTitle}
                    {attempt.submittedAt && ` · ${formatDateTime(attempt.submittedAt)}`}
                  </p>
                </div>
                {attempt.percentage != null && (
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      attempt.passed ? "bg-live/10 text-live" : "bg-danger/10 text-danger"
                    }`}
                  >
                    {attempt.percentage}% · {attempt.passed ? "Passed" : "Not passed"}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </section>

        <section className="min-w-0">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-ink">Your tests</h2>
            <Link to="/app/tests" className="text-xs font-medium text-signal">
              All tests
            </Link>
          </div>
          <div className="mt-3 space-y-2">
            {tests.isError && (
              <p className="text-sm text-danger">{getApiErrorMessage(tests.error)}</p>
            )}
            {tests.data?.length === 0 && (
              <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-ink-soft">
                No tests yet. Create your first one to get started.
              </p>
            )}
            {tests.data?.slice(0, RECENT_TESTS).map((test) => (
              <Link
                key={test.id}
                to={
                  test.status === "DRAFT"
                    ? `/app/tests/${test.id}`
                    : `/app/tests/${test.id}/results`
                }
                className="flex items-center justify-between gap-4 rounded-xl border border-line bg-panel px-4 py-3 hover:border-signal/40"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{test.title}</p>
                  <p className="text-xs text-ink-soft">
                    {test.questionCount} question{test.questionCount === 1 ? "" : "s"} ·{" "}
                    {test.submittedCount} submitted
                  </p>
                </div>
                <TestStatusBadge status={test.status} />
              </Link>
            ))}
          </div>
        </section>
      </div>

      {creating && (
        <CreateTestModal
          onClose={() => setCreating(false)}
          onCreated={(id) => navigate(`/app/tests/${id}`)}
        />
      )}
    </AppLayout>
  );
}
