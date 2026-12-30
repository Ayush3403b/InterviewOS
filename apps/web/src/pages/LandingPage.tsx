import { Link } from "react-router-dom";
import {
  ArrowRight,
  Code2,
  FileText,
  Maximize2,
  Mic,
  Plus,
  ScanFace,
  Smartphone,
  TrendingUp,
  Users,
  VideoOff,
  type LucideIcon,
} from "lucide-react";

import { useAuthStore } from "../features/auth/store";
import { HeroScene } from "../features/landing/HeroScene";
import { SampleFeedback } from "../features/landing/SampleFeedback";

const NAV = [
  { label: "Feedback", href: "#feedback" },
  { label: "Practice", href: "#practice" },
  { label: "Hiring", href: "#hiring" },
  { label: "Monitoring", href: "#monitoring" },
  { label: "Questions", href: "#questions" },
];

const PRACTICE: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: Mic,
    title: "Speak or type",
    text: "Questions are read aloud. Answer by voice or keyboard, whichever feels natural.",
  },
  {
    icon: Code2,
    title: "Write real code",
    text: "A code editor sits next to the question, so you can add working code to your answer.",
  },
  {
    icon: FileText,
    title: "Fix your resume",
    text: "Match it against a job description, improve the wording and bring in your GitHub projects.",
  },
  {
    icon: TrendingUp,
    title: "See what to work on",
    text: "Every interview ends in a report and a coaching plan, and your scores are tracked over time.",
  },
];

const HIRING = [
  {
    title: "Build a test",
    text: "Type a list of topics, or upload PDFs and photos of questions. AI drafts the test and you edit it.",
  },
  {
    title: "Share one code",
    text: "Candidates open a link or enter an 8-character code. Everyone gets the same timer and one attempt.",
  },
  {
    title: "Compare results",
    text: "Scores, pass rate and the monitoring report for each candidate sit side by side.",
  },
];

const SIGNALS: { icon: LucideIcon; text: string }[] = [
  { icon: ScanFace, text: "A different person takes over" },
  { icon: Users, text: "Someone else comes into view" },
  { icon: Smartphone, text: "A phone, book or laptop appears" },
  { icon: Maximize2, text: "The candidate leaves fullscreen or switches tabs" },
  { icon: VideoOff, text: "The camera is unplugged or the face is hidden" },
];

const FAQ = [
  {
    q: "Is my video recorded?",
    a: "No continuous video is saved. The checks run inside your browser. A photo is saved at the start to confirm it's you, and a still image may be saved when something is flagged. You're asked to agree before the camera turns on.",
  },
  {
    q: "Can the monitoring fail someone by itself?",
    a: "It only flags moments for a person to review. The one automatic action is in tests: leaving fullscreen more than twice submits the test, and candidates are told this before they start.",
  },
  {
    q: "What do I need to take a test?",
    a: "A computer with a camera and microphone, and an up-to-date browser. There's nothing to install. A readiness check runs before the timer starts.",
  },
  {
    q: "How do I get a recruiter account?",
    a: "Sign up normally, then ask your InterviewOS administrator to switch your account to recruiter.",
  },
];

const WRAP = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const SECTION = "scroll-mt-16 py-16 sm:py-24";
const HEADING = "max-w-2xl text-3xl font-semibold leading-tight sm:text-4xl";

export default function LandingPage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const start = isAuthenticated
    ? { to: "/app", label: "Open dashboard" }
    : { to: "/register", label: "Get started" };

  return (
    <div className="bg-panel text-ink">
      <header className="sticky top-0 z-30 bg-ink text-white">
        <div className={`${WRAP} flex h-16 items-center justify-between gap-4`}>
          <Link to="/" className="font-display text-lg font-semibold">
            InterviewOS
          </Link>
          <nav aria-label="Page sections" className="hidden gap-7 text-sm text-white/75 md:flex">
            {NAV.map(({ label, href }) => (
              <a key={href} href={href} className="hover:text-white">
                {label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-1 text-sm font-semibold sm:gap-2">
            {!isAuthenticated && (
              <Link to="/login" className="px-3 py-2.5 hover:text-white/75">
                Sign in
              </Link>
            )}
            <Link
              to={start.to}
              className="rounded-lg bg-white px-4 py-2.5 text-ink hover:bg-white/85"
            >
              {start.label}
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* The scene overlaps the next section, so the blue field stops partway down it. */}
        <section className="bg-[linear-gradient(to_bottom,var(--color-ink)_0,var(--color-signal-strong)_70%,var(--color-panel)_70%)]">
          <div className={`${WRAP} pt-12 sm:pt-20`}>
            <div className="mx-auto max-w-3xl text-center text-white">
              <h1 className="text-balance text-4xl font-semibold leading-[1.08] sm:text-[3.25rem]">
                Every interview, scored the same careful way.
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-white/80">
                Practice with an AI interviewer and get honest feedback, or test candidates
                with camera monitoring built in.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3 font-semibold">
                <Link
                  to={start.to}
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-signal px-6 hover:bg-[#4a84f5]"
                >
                  {start.label} <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#feedback"
                  className="inline-flex min-h-12 items-center rounded-xl border border-white/30 px-6 hover:bg-white/10"
                >
                  See sample feedback
                </a>
              </div>
            </div>
            <div className="mx-auto mt-12 max-w-5xl animate-rise-in sm:mt-16">
              <HeroScene />
            </div>
          </div>
        </section>

        <section id="feedback" className={SECTION}>
          <div className={WRAP}>
            <h2 className={HEADING}>Feedback that tells you what to say next time</h2>
            <p className="mb-8 mt-4 max-w-2xl text-lg text-ink-soft">
              Pick an interview type to see a question, an answer and how it's scored.
            </p>
            <SampleFeedback />
          </div>
        </section>

        <section id="practice" className={`${SECTION} bg-surface`}>
          <div className={WRAP}>
            <h2 className={HEADING}>Practice until the real one feels familiar</h2>
            <ul className="mt-10 grid gap-x-12 gap-y-10 sm:grid-cols-2">
              {PRACTICE.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex gap-5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-signal text-white">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-xl font-semibold">{title}</h3>
                    <p className="mt-1.5 leading-relaxed text-ink-soft">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="hiring" className={SECTION}>
          <div className={WRAP}>
            <h2 className={HEADING}>Screen a whole class or applicant list with one test</h2>
            <ol className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
              {HIRING.map(({ title, text }) => (
                <li key={title} className="border-t-4 border-signal pt-5">
                  <h3 className="text-xl font-semibold">{title}</h3>
                  <p className="mt-2 leading-relaxed text-ink-soft">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="monitoring" className={`${SECTION} bg-signal-strong text-white`}>
          <div className={`${WRAP} grid gap-12 lg:grid-cols-2 lg:gap-16`}>
            <div>
              <h2 className={HEADING}>Monitoring that shows its evidence</h2>
              <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/85">
                The checks run in the candidate's browser, so there's no video stream to
                store. When something looks wrong, reviewers get a timeline of what
                happened, with a photo for key moments, and make the decision themselves.
              </p>
            </div>
            <ul className="divide-y divide-white/20 border-y border-white/20">
              {SIGNALS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-4 py-4 text-lg">
                  <Icon className="h-5 w-5 shrink-0" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="questions" className={SECTION}>
          <div className={`${WRAP} grid gap-8 lg:grid-cols-[1fr_1.6fr] lg:gap-16`}>
            <h2 className={HEADING}>Common questions</h2>
            <div className="divide-y divide-line border-y border-line">
              {FAQ.map(({ q, a }) => (
                <details key={q} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                    {q}
                    <Plus className="h-5 w-5 shrink-0 text-signal transition group-open:rotate-45" />
                  </summary>
                  <p className="max-w-prose pb-6 leading-relaxed text-ink-soft">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-ink text-white">
        <div className={`${WRAP} py-16 sm:py-20`}>
          <div className="flex flex-wrap items-center justify-between gap-8">
            <h2 className={HEADING}>Try your first interview today</h2>
            <Link
              to={start.to}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-white px-6 font-semibold text-ink hover:bg-white/85"
            >
              {start.label} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-14 flex flex-wrap justify-between gap-x-8 gap-y-4 border-t border-white/15 pt-6 text-sm text-white/70">
            <p className="font-display font-semibold text-white">InterviewOS</p>
            <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-3">
              {NAV.map(({ label, href }) => (
                <a key={href} href={href} className="hover:text-white">
                  {label}
                </a>
              ))}
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
