import type { ComponentType } from "react";
import { createBrowserRouter } from "react-router-dom";

import { PageLoading } from "../components/PageLoading";
import { ProtectedRoute } from "./ProtectedRoute";
import { PublicOnlyRoute } from "./PublicOnlyRoute";
import { lazyImport } from "./lazyImport";

/** Every page is its own download, so visitors only fetch what they open. */
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({
  Component: (await lazyImport(load)).default,
});

const authPage = (
  name:
    | "LoginPage"
    | "RegisterPage"
    | "VerifyEmailPage"
    | "ForgotPasswordPage"
    | "ResetPasswordPage"
) =>
  page(async () => ({ default: (await import("../features/auth"))[name] }));

export const router = createBrowserRouter([
  {
    HydrateFallback: PageLoading,
    children: [
      { path: "/", lazy: page(() => import("../pages/LandingPage")) },
      {
        path: "/report/share/:shareToken",
        lazy: page(async () => ({
          default: (await import("../pages/PublicReportPage")).PublicReportPage,
        })),
      },
      { path: "/verify-email", lazy: authPage("VerifyEmailPage") },

      {
        element: <PublicOnlyRoute />,
        children: [
          { path: "/login", lazy: authPage("LoginPage") },
          { path: "/register", lazy: authPage("RegisterPage") },
          { path: "/forgot-password", lazy: authPage("ForgotPasswordPage") },
          { path: "/reset-password", lazy: authPage("ResetPasswordPage") },
        ],
      },

      /* ── Any signed-in user ─────────────────────────────── */
      {
        element: <ProtectedRoute />,
        children: [
          { path: "/app", lazy: page(() => import("../pages/HomePage")) },
          {
            path: "/app/interviews/:id",
            lazy: page(() => import("../pages/InterviewSessionPage")),
          },
          { path: "/app/resume", lazy: page(() => import("../pages/ResumePage")) },
          {
            path: "/app/analytics",
            lazy: page(async () => ({
              default: (await import("../pages/AnalyticsPage")).AnalyticsPage,
            })),
          },
          { path: "/app/tests", lazy: page(() => import("../pages/TestsPage")) },
          /** The link shared with candidates - signed-out visitors log in and land back here. */
          { path: "/app/take/:code", lazy: page(() => import("../pages/TakeTestPage")) },
        ],
      },

      /* ── Recruiters, faculty and admins ─────────────────── */
      {
        element: <ProtectedRoute allow={["recruiter", "admin"]} />,
        children: [
          {
            path: "/app/proctoring/flagged",
            lazy: page(() => import("../pages/FlaggedSessionsPage")),
          },
          {
            path: "/app/proctoring/sessions/:id",
            lazy: page(() => import("../pages/ProctoringSessionDetailPage")),
          },
          { path: "/app/tests/:id", lazy: page(() => import("../pages/TestEditorPage")) },
          {
            path: "/app/tests/:id/results",
            lazy: page(() => import("../pages/TestResultsPage")),
          },
          {
            path: "/app/tests/:id/results/:attemptId",
            lazy: page(() => import("../pages/TestAttemptReviewPage")),
          },
        ],
      },

      /* ── Admins only ────────────────────────────────────── */
      {
        element: <ProtectedRoute allow={["admin"]} />,
        children: [{ path: "/app/users", lazy: page(() => import("../pages/UsersPage")) }],
      },

      { path: "*", lazy: page(() => import("../pages/NotFoundPage")) },
    ],
  },
]);
