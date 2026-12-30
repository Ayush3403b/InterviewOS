import type { UserRole } from "../features/auth/types";

/**
 * Where each role lands after auth. Every role uses /app, and
 * pages/HomePage.tsx shows the dashboard for that role (see roles.ts).
 */
const ROLE_HOME_PATHS: Record<UserRole, string> = {
  student: "/app",
  recruiter: "/app",
  faculty: "/app",
  admin: "/app",
  super_admin: "/app",
};

export function homePathForRole(role: UserRole): string {
  return ROLE_HOME_PATHS[role] ?? "/app";
}
