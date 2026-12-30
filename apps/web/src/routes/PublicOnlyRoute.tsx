import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuthStore } from "../features/auth/store";
import { homePathForRole } from "./homePathForRole";

export function PublicOnlyRoute() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const location = useLocation();

  if (isAuthenticated && user) {
    // Signing in re-renders this route before the login page's own redirect
    // lands, so both must agree on the page the visitor came for.
    const from = (location.state as { from?: string } | null)?.from;

    return <Navigate to={from ?? homePathForRole(user.role)} replace />;
  }

  return <Outlet />;
}
