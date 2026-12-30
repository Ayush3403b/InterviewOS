import {
  BarChart3,
  ClipboardList,
  FileUser,
  LayoutDashboard,
  ShieldAlert,
  Users,
  type LucideIcon,
} from "lucide-react";

import type { UserRole } from "../features/auth/types";

/**
 * The one place that says what each role gets. To add institutions
 * later: add an "institution" workspace here with its nav, point its
 * role at it, and register its dashboard in pages/HomePage.tsx.
 */
export type Workspace = "student" | "recruiter" | "admin";

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
}

export const WORKSPACE_FOR_ROLE: Record<UserRole, Workspace> = {
  student: "student",
  recruiter: "recruiter",
  faculty: "recruiter",
  admin: "admin",
  super_admin: "admin",
};

const DASHBOARD: NavItem = { label: "Dashboard", to: "/app", icon: LayoutDashboard };
const TESTS: NavItem = { label: "Tests", to: "/app/tests", icon: ClipboardList };
const FLAGGED: NavItem = {
  label: "Flagged",
  to: "/app/proctoring/flagged",
  icon: ShieldAlert,
};

export const WORKSPACE_NAV: Record<Workspace, NavItem[]> = {
  student: [
    DASHBOARD,
    TESTS,
    { label: "Analytics", to: "/app/analytics", icon: BarChart3 },
    { label: "Resume", to: "/app/resume", icon: FileUser },
  ],
  recruiter: [DASHBOARD, TESTS, FLAGGED],
  admin: [
    DASHBOARD,
    { label: "Users", to: "/app/users", icon: Users },
    TESTS,
    FLAGGED,
  ],
};

export const ROLE_LABELS: Record<UserRole, string> = {
  student: "Student",
  recruiter: "Recruiter",
  faculty: "Faculty",
  admin: "Admin",
  super_admin: "Super Admin",
};

/** An unknown role (say, a newer API) gets the least-privileged workspace. */
export function workspaceForRole(role: UserRole | undefined): Workspace {
  return (role && WORKSPACE_FOR_ROLE[role]) ?? "student";
}
