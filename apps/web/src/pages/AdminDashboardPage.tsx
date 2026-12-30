import { Link } from "react-router-dom";
import { ClipboardList, Mic, ShieldAlert, Users } from "lucide-react";

import { AppLayout } from "../layouts/AppLayout";
import type { UserRole } from "../features/auth/types";
import { StatCard, useAdminOverview, useAiBudget } from "../features/dashboard";
import { useUsers } from "../features/users";
import { getApiErrorMessage } from "../lib/apiClient";
import { ROLE_LABELS } from "../routes/roles";

const NEWEST_USERS = 5;

const sum = (counts: Record<string, number>) =>
  Object.values(counts).reduce((total, count) => total + count, 0);

export default function AdminDashboardPage() {
  const overview = useAdminOverview();
  const budget = useAiBudget();
  const newest = useUsers({ page: 1 });

  const data = overview.data;

  return (
    <AppLayout>
      <h1 className="font-display text-2xl font-bold text-ink">Platform overview</h1>
      <p className="mt-1 text-sm text-ink-soft">
        Everyone and everything on InterviewOS.
      </p>

      {overview.isError && (
        <p className="mt-6 rounded-lg bg-danger/5 px-3.5 py-2.5 text-sm text-danger">
          {getApiErrorMessage(overview.error)}
        </p>
      )}

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Users"
          value={data ? String(sum(data.usersByRole)) : "—"}
          hint={data && `${data.newUsersThisWeek} new this week`}
          icon={<Users className="h-4 w-4" />}
        />
        <StatCard
          label="Interviews"
          value={data ? String(sum(data.interviewsByStatus)) : "—"}
          hint={data && `${data.interviewsByStatus.COMPLETED ?? 0} completed`}
          icon={<Mic className="h-4 w-4" />}
        />
        <StatCard
          label="Tests"
          value={data ? String(sum(data.testsByStatus)) : "—"}
          hint={data && `${data.submittedAttempts} submissions`}
          icon={<ClipboardList className="h-4 w-4" />}
        />
        <StatCard
          label="Flagged sessions"
          value={data ? String(data.flaggedSessions) : "—"}
          hint="Waiting for review"
          icon={<ShieldAlert className="h-4 w-4" />}
        />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section className="min-w-0">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-ink">Newest users</h2>
            <Link to="/app/users" className="text-xs font-medium text-signal">
              Manage users
            </Link>
          </div>
          {newest.isError && (
            <p className="mt-3 text-sm text-danger">{getApiErrorMessage(newest.error)}</p>
          )}
          <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-panel">
            {newest.data?.users.slice(0, NEWEST_USERS).map((user) => (
              <li key={user.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">
                    {user.firstName} {user.lastName}
                  </p>
                  <p className="truncate text-xs text-ink-soft">{user.email}</p>
                </div>
                <span className="shrink-0 text-xs font-medium text-ink-soft">
                  {ROLE_LABELS[user.role]}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <div className="min-w-0 space-y-8">
          <section>
            <h2 className="font-display text-base font-semibold text-ink">Users by role</h2>
            <dl className="mt-3 divide-y divide-line rounded-xl border border-line bg-panel text-sm">
              {(Object.keys(ROLE_LABELS) as UserRole[]).map((role) => (
                <div key={role} className="flex justify-between px-4 py-2.5">
                  <dt className="text-ink-soft">{ROLE_LABELS[role]}</dt>
                  <dd className="font-medium text-ink">
                    {data ? (data.usersByRole[role] ?? 0) : "—"}
                  </dd>
                </div>
              ))}
              <div className="flex justify-between px-4 py-2.5">
                <dt className="text-ink-soft">Suspended (any role)</dt>
                <dd className="font-medium text-ink">{data?.suspendedUsers ?? "—"}</dd>
              </div>
            </dl>
          </section>

          <section>
            <h2 className="font-display text-base font-semibold text-ink">
              AI spend this month
            </h2>
            <div className="mt-3 rounded-xl border border-line bg-panel px-4 py-3.5">
              {budget.isError ? (
                <p className="text-sm text-danger">{getApiErrorMessage(budget.error)}</p>
              ) : (
                <>
                  <p className="font-display text-xl font-semibold text-ink">
                    {budget.data ? `$${budget.data.monthlySpendUsd.toFixed(2)}` : "—"}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-soft">
                    {budget.data &&
                      `${budget.data.monthlyUtilizationPercent}% of the $${budget.data.monthlyBudgetUsd} budget (estimated)`}
                  </p>
                  {budget.data?.alerts.map((alert) => (
                    <p key={alert} className="mt-2 text-xs font-medium text-warn">
                      {alert}
                    </p>
                  ))}
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </AppLayout>
  );
}
