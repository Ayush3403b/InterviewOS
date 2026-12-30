import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuthStore } from "../features/auth/store";
import { workspaceForRole, type Workspace } from "./roles";

/**
 * Layout route: signed-out visitors go to login, and signed-in ones
 * whose workspace isn't in `allow` go to their own dashboard. This only
 * keeps the UI tidy - the API enforces the real permissions.
 */
export function ProtectedRoute({ allow }: { allow?: Workspace[] }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const role = useAuthStore((state) => state.user?.role);
  const location = useLocation();

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  if (allow && !allow.includes(workspaceForRole(role))) {
    return <Navigate to="/app" replace />;
  }

  return <Outlet />;
}
