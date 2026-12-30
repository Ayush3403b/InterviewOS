import { lazy, Suspense } from "react";

import { useAuthStore } from "../features/auth/store";
import { AppLayout } from "../layouts/AppLayout";
import { lazyImport } from "../routes/lazyImport";
import { workspaceForRole } from "../routes/roles";

const DASHBOARDS = {
  student: lazy(() => lazyImport(() => import("./StudentDashboardPage"))),
  recruiter: lazy(() => lazyImport(() => import("./RecruiterDashboardPage"))),
  admin: lazy(() => lazyImport(() => import("./AdminDashboardPage"))),
};

/** `/app` - shows the dashboard that belongs to the signed-in user's role. */
export default function HomePage() {
  const role = useAuthStore((state) => state.user?.role);
  const Dashboard = DASHBOARDS[workspaceForRole(role)];

  return (
    <Suspense
      fallback={
        <AppLayout>
          <p className="text-sm text-ink-soft">Loading...</p>
        </AppLayout>
      }
    >
      <Dashboard />
    </Suspense>
  );
}
