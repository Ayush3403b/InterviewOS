import type { ReactNode } from "react";
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { LogOut, User } from "lucide-react";

import { useAuthStore } from "../features/auth/store";
import { authApi } from "../features/auth";
import { ROLE_LABELS, WORKSPACE_NAV, workspaceForRole } from "../routes/roles";

function navLinkClass(isActive: boolean) {
  return `flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
    isActive
      ? "bg-signal/10 text-signal font-semibold"
      : "text-ink-soft hover:bg-surface hover:text-ink"
  }`;
}

export function AppLayout({
  children,
  noPadding = false,
}: {
  children: ReactNode;
  noPadding?: boolean;
}) {
  const user = useAuthStore((state) => state.user);
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const clearSession = useAuthStore((state) => state.clearSession);
  const navigate = useNavigate();

  const navItems = WORKSPACE_NAV[workspaceForRole(user?.role)];
  const navLinks = navItems.map(({ label, icon: Icon, to }) => (
    <NavLink
      key={to}
      to={to}
      end={to === "/app"}
      className={({ isActive }) => navLinkClass(isActive)}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span>{label}</span>
    </NavLink>
  ));

  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    } catch {
      // Sign the user out locally regardless of API outcome.
    } finally {
      clearSession();
      navigate("/login", { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      {/* ── Top Header Navigation Bar ────────────────────────── */}
      <header className="sticky top-0 z-30 border-b border-line bg-panel/90 backdrop-blur">
        <div className="flex h-16 w-full items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/app"
              className="font-display text-base font-bold tracking-tight text-ink flex items-center gap-2"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-signal text-white font-bold text-sm shadow-sm">
                OS
              </span>
              <span>InterviewOS</span>
            </Link>
          </div>

          <div className="relative">
            <button
              onClick={() => setMenuOpen((open) => !open)}
              className="flex items-center gap-2.5 rounded-full border border-line bg-panel py-1 pr-3 pl-1 text-sm shadow-sm hover:border-signal/40 transition active:scale-95"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-signal/10 text-signal">
                <User className="h-3.5 w-3.5" />
              </span>
              <span className="font-semibold text-ink">
                {user ? `${user.firstName} ${user.lastName}` : "Profile"}
              </span>
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl border border-line bg-panel py-1.5 shadow-xl z-50">
                <div className="border-b border-line px-3.5 py-2.5">
                  <p className="truncate text-sm font-semibold text-ink">
                    {user?.email}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-soft">
                    {user ? ROLE_LABELS[user.role] : ""}
                  </p>
                </div>
                <button
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-sm font-medium text-danger hover:bg-danger/5 transition disabled:opacity-60"
                >
                  <LogOut className="h-4 w-4" />
                  {signingOut ? "Signing out..." : "Sign out"}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* The sidebar is hidden on small screens, so its links move here. */}
        {!noPadding && (
          <nav
            aria-label="Main"
            className="flex gap-1 overflow-x-auto border-t border-line px-3 py-1.5 lg:hidden"
          >
            {navLinks}
          </nav>
        )}
      </header>

      {/* ── Main Layout Body ─────────────────────────────────── */}
      {noPadding ? (
        <main
          className="flex-1 flex flex-col overflow-y-auto"
          style={{ height: "calc(100dvh - 4rem)" }}
        >
          {children}
        </main>
      ) : (
        <div className="flex flex-1 w-full">
          {/* ══════════════════ CONSTANT LEFT SIDEBAR ══════════════════════ */}
          <aside className="sticky top-16 z-20 hidden h-[calc(100vh-4rem)] w-60 shrink-0 border-r border-line bg-panel p-4 lg:block">
            <nav aria-label="Main" className="space-y-1">
              <p className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-ink-soft/70">
                Menu
              </p>
              {navLinks}
            </nav>
          </aside>

          {/* ══════════════════ CONSTANT MAIN CONTENT ══════════════════════ */}
          <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 overflow-y-auto">
            <div className="mx-auto max-w-6xl">
              {children}
            </div>
          </main>
        </div>
      )}
    </div>
  );
}
