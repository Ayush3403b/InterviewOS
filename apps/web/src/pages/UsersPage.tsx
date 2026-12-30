import { useState } from "react";
import { Search } from "lucide-react";

import { AppLayout } from "../layouts/AppLayout";
import { useAuthStore } from "../features/auth/store";
import type { UserRole } from "../features/auth/types";
import {
  useUpdateUserAccess,
  useUsers,
  type AccessChange,
  type ManagedUser,
  type UserStatus,
} from "../features/users";
import { getApiErrorMessage } from "../lib/apiClient";
import { ROLE_LABELS, workspaceForRole } from "../routes/roles";

const ROLES = Object.keys(ROLE_LABELS) as UserRole[];
const isAdminRole = (role: UserRole) => workspaceForRole(role) === "admin";

const FIELD =
  "rounded-lg border border-line bg-panel px-3 py-2 text-sm text-ink outline-none focus:border-signal disabled:opacity-60";

export default function UsersPage() {
  const me = useAuthStore((state) => state.user);
  const isSuperAdmin = me?.role === "super_admin";

  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<UserRole | "">("");
  const [status, setStatus] = useState<UserStatus | "">("");
  const [page, setPage] = useState(1);

  const users = useUsers({
    search: search || undefined,
    role: role || undefined,
    status: status || undefined,
    page,
  });
  const updateAccess = useUpdateUserAccess();

  const pageCount = users.data
    ? Math.max(1, Math.ceil(users.data.total / users.data.limit))
    : 1;

  /** Mirrors AdminUserService: never yourself, and admins only by a super admin. */
  const canEdit = (user: ManagedUser) =>
    user.id !== me?.id && (isSuperAdmin || !isAdminRole(user.role));

  const change = (user: ManagedUser, changes: Omit<AccessChange, "id">) => {
    const name = `${user.firstName} ${user.lastName}`;
    const question = changes.role
      ? `Make ${name} a ${ROLE_LABELS[changes.role]}? They will need to sign in again.`
      : changes.status === "suspended"
        ? `Suspend ${name}? They will be signed out within a few minutes and can't sign back in.`
        : `Reactivate ${name}?`;

    if (window.confirm(question)) {
      updateAccess.mutate({ id: user.id, ...changes });
    }
  };

  return (
    <AppLayout>
      <h1 className="font-display text-2xl font-bold text-ink">Users</h1>
      <p className="mt-1 text-sm text-ink-soft">
        New sign-ups start as students. Change a role here to make someone a recruiter.
      </p>

      <form
        className="mt-6 flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setSearch(draft.trim());
          setPage(1);
        }}
      >
        <input
          type="search"
          aria-label="Search by name or email"
          placeholder="Search name or email"
          maxLength={100}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          className={`${FIELD} min-w-0 basis-3/4 grow sm:max-w-xs sm:basis-0`}
        />
        <button
          type="submit"
          aria-label="Search"
          className="rounded-lg bg-signal px-3 py-2 text-white hover:bg-signal-strong"
        >
          <Search className="h-4 w-4" />
        </button>
        <select
          aria-label="Filter by role"
          value={role}
          onChange={(event) => {
            setRole(event.target.value as UserRole | "");
            setPage(1);
          }}
          className={FIELD}
        >
          <option value="">All roles</option>
          {ROLES.map((option) => (
            <option key={option} value={option}>
              {ROLE_LABELS[option]}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as UserStatus | "");
            setPage(1);
          }}
          className={FIELD}
        >
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </form>

      {(users.isError || updateAccess.isError) && (
        <p role="alert" className="mt-4 rounded-lg bg-danger/5 px-3.5 py-2.5 text-sm text-danger">
          {getApiErrorMessage(updateAccess.error ?? users.error)}
        </p>
      )}

      <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-panel">
        {users.isLoading && <li className="px-4 py-6 text-sm text-ink-soft">Loading users...</li>}
        {users.data?.users.length === 0 && (
          <li className="px-4 py-6 text-center text-sm text-ink-soft">No users match.</li>
        )}
        {users.data?.users.map((user) => {
          const name = `${user.firstName} ${user.lastName}`;
          const locked = !canEdit(user) || updateAccess.isPending;

          return (
            <li key={user.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1 basis-56">
                <p className="truncate text-sm font-medium text-ink">
                  {name}
                  {user.id === me?.id && <span className="text-ink-soft"> (you)</span>}
                  {user.status === "suspended" && (
                    <span className="ml-2 rounded-full bg-danger/10 px-2 py-0.5 text-xs font-medium text-danger">
                      Suspended
                    </span>
                  )}
                </p>
                <p className="truncate text-xs text-ink-soft">
                  {user.email}
                  {!user.isEmailVerified && " · email not verified"}
                </p>
              </div>
              <select
                aria-label={`Role for ${name}`}
                value={user.role}
                disabled={locked}
                onChange={(event) => change(user, { role: event.target.value as UserRole })}
                className={FIELD}
              >
                {ROLES.map((option) => (
                  <option
                    key={option}
                    value={option}
                    disabled={!isSuperAdmin && isAdminRole(option)}
                  >
                    {ROLE_LABELS[option]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={locked}
                aria-label={`${user.status === "suspended" ? "Reactivate" : "Suspend"} ${name}`}
                onClick={() =>
                  change(user, {
                    status: user.status === "suspended" ? "active" : "suspended",
                  })
                }
                className="w-24 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink hover:border-signal/50 disabled:opacity-40"
              >
                {user.status === "suspended" ? "Reactivate" : "Suspend"}
              </button>
            </li>
          );
        })}
      </ul>

      {pageCount > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <button
            onClick={() => setPage(page - 1)}
            disabled={page === 1}
            className="rounded-lg border border-line px-3 py-1.5 font-medium text-ink-soft disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs text-ink-soft">
            Page {page} of {pageCount}
          </span>
          <button
            onClick={() => setPage(page + 1)}
            disabled={page >= pageCount}
            className="rounded-lg border border-line px-3 py-1.5 font-medium text-signal disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </AppLayout>
  );
}
