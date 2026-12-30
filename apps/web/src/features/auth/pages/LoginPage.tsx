import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { AuthLayout } from "../components/AuthLayout";
import { FormField } from "../components/FormField";
import { Button } from "../components/Button";
import { Alert } from "../components/Alert";
import { Captcha } from "../components/Captcha";

import { loginSchema, type LoginFormValues } from "../schemas";
import { login } from "../api";
import { useAuthStore } from "../store";
import { getApiErrorMessage } from "../../../lib/apiClient";
import { homePathForRole } from "../../../routes/homePathForRole";

/** Created by `npm run seed:demo`, removed by `npm run clean:demo`. */
const DEMO_PASSWORD = "DemoPassword123!";
const DEMO_ACCOUNTS = [
  { role: "Student", email: "demo.student@interviewos.local" },
  { role: "Recruiter", email: "demo.recruiter@interviewos.local" },
  { role: "Admin", email: "demo.admin@interviewos.local" },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setSession = useAuthStore((state) => state.setSession);

  const [formError, setFormError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState<string | null>(
    null
  );
  /** null = hasn't reported in yet (still loading/waiting on the
   *  widget); "" = CAPTCHA isn't configured, nothing to wait for. */
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);

  const {
    register: field,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) });

  const fillDemoAccount = (email: string) => {
    setValue("email", email, { shouldValidate: true });
    setValue("password", DEMO_PASSWORD, { shouldValidate: true });
    setFormError(null);
  };

  const redirectTo =
    (location.state as { from?: string } | null)?.from ?? null;

  const onSubmit = async (values: LoginFormValues) => {
    setFormError(null);
    setNeedsVerification(null);

    try {
      const result = await login({
        ...values,
        captchaToken: captchaToken ?? undefined,
      });
      setSession(result.user, result.accessToken, result.refreshToken);
      navigate(redirectTo ?? homePathForRole(result.user.role), {
        replace: true,
      });
    } catch (error) {
      const message = getApiErrorMessage(error);

      if (message.toLowerCase().includes("verify")) {
        setNeedsVerification(values.email);
      } else {
        setFormError(message);
      }
      // A used/expired CAPTCHA token can't be replayed - clear it so
      // the widget's next completion (or the no-op path) provides a
      // fresh one before the next submit attempt.
      setCaptchaToken(null);
    }
  };

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title="Sign in to InterviewOS"
      footer={
        <>
          Don't have an account?{" "}
          <Link to="/register" className="font-medium text-signal">
            Create one
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {formError && <Alert variant="error">{formError}</Alert>}

        {needsVerification && (
          <Alert variant="error">
            Verify {needsVerification} before signing in.{" "}
            <Link
              to={`/verify-email?email=${encodeURIComponent(needsVerification)}`}
              className="font-medium underline"
            >
              Resend the link
            </Link>
          </Alert>
        )}

        <FormField
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...field("email")}
        />

        <FormField
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...field("password")}
        />

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-sm font-medium text-signal"
          >
            Forgot password?
          </Link>
        </div>

        <Captcha onVerify={setCaptchaToken} onExpire={() => setCaptchaToken(null)} />

        <Button type="submit" loading={isSubmitting} disabled={captchaToken === null}>
          Sign in
        </Button>

        {/* TEMPORARY: shown on the live site too. Delete before real users sign up. */}
        <div className="rounded-lg border border-line bg-surface p-3.5 text-sm">
          <p className="font-semibold text-ink">Test accounts</p>
          <p className="mt-0.5 text-ink-soft">
            Pick one to fill in the form. Password:{" "}
            <span className="font-mono text-ink">{DEMO_PASSWORD}</span>
          </p>
          <ul className="mt-2.5 space-y-1.5">
            {DEMO_ACCOUNTS.map(({ role, email }) => (
              <li key={email}>
                <button
                  type="button"
                  onClick={() => fillDemoAccount(email)}
                  className="flex w-full flex-wrap justify-between gap-x-3 rounded-md border border-line bg-panel px-3 py-2 text-left transition hover:border-signal"
                >
                  <span className="font-medium text-ink">{role}</span>
                  <span className="text-ink-soft">{email}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </form>
    </AuthLayout>
  );
}
