import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";

import heroLarge from "../assets/landing/interview-1600.webp";
import heroSmall from "../assets/landing/interview-900.webp";
import studentPhoto from "../assets/landing/student.webp";
import reportShot from "../assets/landing/report.webp";
import resultsShot from "../assets/landing/results.webp";
import monitoringShot from "../assets/landing/monitoring.webp";
import { useAuthStore } from "../features/auth/store";
import { ProductShot } from "../features/landing/ProductShot";
import { SampleFeedback } from "../features/landing/SampleFeedback";

/** This page has its own colours and typeface, warmer than the app's. */
const THEME = {
  "--color-ink": "#14213d",
  "--color-ink-soft": "#4d5669",
  "--color-signal": "#2456d6",
  "--color-signal-strong": "#1b45b4",
  "--color-peach": "#ffd3b8",
  "--font-display": '"Schibsted Grotesk", ui-sans-serif, system-ui, sans-serif',
  "--font-body": '"Schibsted Grotesk", ui-sans-serif, system-ui, sans-serif',
} as CSSProperties;

const NAV = [
  { label: "Practice", href: "#practice" },
  { label: "Feedback", href: "#feedback" },
  { label: "For recruiters", href: "#hiring" },
  { label: "Monitoring", href: "#monitoring" },
];

const PRACTICE = [
  {
    title: "Answer out loud or type",
    text: "Questions are read to you. Reply by voice or keyboard, whichever feels natural.",
  },
  {
    title: "Write code next to the question",
    text: "Coding rounds come with an editor, so your working code is part of the answer.",
  },
  {
    title: "Get your resume ready too",
    text: "Match it to a job description, tighten the wording and bring in your GitHub projects.",
  },
];

const HIRING = [
  {
    title: "Build the test",
    text: "Type a list of topics, or upload PDFs and photos of questions. AI drafts it and you edit.",
  },
  {
    title: "Send one code",
    text: "Candidates open a link or enter 8 characters. Everyone gets the same timer and one attempt.",
  },
  {
    title: "Read the results",
    text: "Scores, pass rate and each person's monitoring report are in one table.",
  },
];

const SIGNALS = [
  "A different person takes over",
  "Someone else comes into view",
  "A phone, book or laptop appears",
  "The candidate leaves fullscreen or switches tabs",
  "The camera is unplugged or the face is hidden",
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

const WRAP = "mx-auto w-full max-w-[76rem] px-5 sm:px-8";
const SECTION = "scroll-mt-16 py-16 sm:py-24";
const HEADING = "text-balance text-3xl font-bold leading-[1.1] tracking-tight sm:text-[2.6rem]";
const BUTTON =
  "inline-flex min-h-12 items-center rounded-full bg-signal px-7 font-semibold text-white transition-colors hover:bg-signal-strong";

export default function LandingPage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const start = isAuthenticated
    ? { to: "/app", label: "Open dashboard" }
    : { to: "/register", label: "Start practicing" };

  return (
    <div style={THEME} className="bg-white font-body text-ink">
      <header className="sticky top-0 z-30 bg-(--color-peach)">
        <div className={`${WRAP} flex h-16 items-center justify-between gap-4`}>
          <Link to="/" className="text-xl font-bold tracking-tight">
            InterviewOS
          </Link>
          <nav aria-label="Page sections" className="hidden gap-8 font-medium md:flex">
            {NAV.map(({ label, href }) => (
              <a key={href} href={href} className="underline-offset-4 hover:underline">
                {label}
              </a>
            ))}
          </nav>
          {/* Phones get the main button in the hero, right below this bar. */}
          <div className="flex items-center gap-3 font-semibold">
            {!isAuthenticated && (
              <Link to="/login" className="px-2 py-2.5 underline-offset-4 hover:underline">
                Sign in
              </Link>
            )}
            <Link
              to={start.to}
              className="hidden rounded-full bg-ink px-5 py-2.5 text-white transition-colors hover:bg-signal-strong sm:block"
            >
              {start.label}
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* The photo hangs over the edge of the colour, into the next section. */}
        <section className="bg-[linear-gradient(to_bottom,var(--color-peach)_78%,white_78%)]">
          <div className={`${WRAP} pt-10 sm:pt-16`}>
            <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1.45fr_1fr]">
              <h1 className="text-balance text-[2.6rem] font-bold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
                Have the interview before the interview.
              </h1>
              <div>
                <p className="text-lg leading-relaxed">
                  Rehearse with an AI interviewer that asks real questions, listens to your
                  answers and tells you how to make them better.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <Link to={start.to} className={BUTTON}>
                    {start.label}
                  </Link>
                  <a href="#hiring" className="py-2 font-semibold underline underline-offset-4 hover:no-underline">
                    I'm hiring
                  </a>
                </div>
              </div>
            </div>
            <img
              src={heroLarge}
              srcSet={`${heroSmall} 900w, ${heroLarge} 1600w`}
              sizes="(min-width: 1216px) 1152px, 100vw"
              width={1600}
              height={1067}
              fetchPriority="high"
              alt="Two people talking across a table by a window during an interview"
              className="mt-10 aspect-[4/3] w-full rounded-2xl object-cover object-[50%_8%] sm:mt-14 sm:aspect-[2/1]"
            />
          </div>
        </section>

        <section id="practice" className={SECTION}>
          <div className={`${WRAP} grid items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-20`}>
            <div>
              <h2 className={HEADING}>Practice at your own desk, as often as you like</h2>
              <dl className="mt-8 space-y-6">
                {PRACTICE.map(({ title, text }) => (
                  <div key={title}>
                    <dt className="text-xl font-semibold">{title}</dt>
                    <dd className="mt-1 max-w-md text-lg leading-relaxed text-ink-soft">{text}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <img
              src={studentPhoto}
              width={1200}
              height={799}
              loading="lazy"
              alt="A student concentrating on a laptop at a desk"
              className="aspect-[5/4] w-full rounded-2xl object-cover object-[60%_50%]"
            />
          </div>
        </section>

        <section id="feedback" className={`${SECTION} bg-[#eaf0ff]`}>
          <div className={WRAP}>
            <h2 className={`${HEADING} max-w-2xl`}>Feedback that tells you what to say next time</h2>
            <div className="mt-10">
              <SampleFeedback />
            </div>
            <div className="mt-20 grid items-center gap-10 lg:grid-cols-[1.5fr_1fr] lg:gap-16">
              <ProductShot
                src={reportShot}
                width={1652}
                height={1408}
                alt="Sample interview report with a written summary, six skill scores and two skill gaps to work on"
              />
              <div>
                <h3 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  A full report after every interview
                </h3>
                <p className="mt-4 text-lg leading-relaxed text-ink-soft">
                  See where you're strong, what's holding you back and a coaching plan for
                  closing the gap. Your scores are tracked, so you can watch them move.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="hiring" className={`${SECTION} bg-(--color-peach)`}>
          <div className={WRAP}>
            <h2 className={`${HEADING} max-w-3xl`}>Hiring? Test every applicant with one link</h2>
            <dl className="mb-12 mt-8 grid gap-8 md:grid-cols-3 md:gap-12">
              {HIRING.map(({ title, text }) => (
                <div key={title}>
                  <dt className="text-xl font-semibold">{title}</dt>
                  <dd className="mt-1.5 leading-relaxed text-ink/80">{text}</dd>
                </div>
              ))}
            </dl>
            <ProductShot
              src={resultsShot}
              width={1816}
              height={1156}
              alt="Sample results page: six candidates with their score, monitoring level and submission time"
            />
          </div>
        </section>

        <section id="monitoring" className={`${SECTION} bg-ink text-white`}>
          <div className={`${WRAP} grid items-center gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-16`}>
            <div>
              <h2 className={HEADING}>Monitoring that shows its evidence</h2>
              <p className="mt-5 text-lg leading-relaxed text-white/80">
                The camera checks run in the candidate's browser, so there's no video stream
                to store. You get a timeline of what happened and make the call yourself.
              </p>
              <p className="mt-8 font-semibold text-(--color-peach)">What gets flagged</p>
              <ul className="mt-2 divide-y divide-white/15 text-lg">
                {SIGNALS.map((signal) => (
                  <li key={signal} className="py-3">
                    {signal}
                  </li>
                ))}
              </ul>
            </div>
            <ProductShot
              src={monitoringShot}
              width={1752}
              height={1154}
              alt="Sample monitoring report: a candidate left fullscreen and switched tabs, with times and review buttons"
            />
          </div>
        </section>

        <section id="questions" className={SECTION}>
          <div className={`${WRAP} grid gap-8 lg:grid-cols-[1fr_1.6fr] lg:gap-16`}>
            <h2 className={HEADING}>Good to know</h2>
            <div className="divide-y divide-line border-y border-line">
              {FAQ.map(({ q, a }) => (
                <details key={q} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                    {q}
                    <Plus className="h-5 w-5 shrink-0 text-signal transition group-open:rotate-45" />
                  </summary>
                  <p className="max-w-prose pb-6 text-lg leading-relaxed text-ink-soft">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-signal-strong text-white">
        <div className={`${WRAP} pb-8 pt-16 sm:pt-24`}>
          <h2 className="max-w-3xl text-balance text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
            Your next interview could be a practice one.
          </h2>
          <Link
            to={start.to}
            className="mt-8 inline-flex min-h-12 items-center rounded-full bg-(--color-peach) px-7 font-semibold text-ink transition-colors hover:bg-white"
          >
            {start.label}
          </Link>
          <div className="mt-20 flex flex-wrap justify-between gap-x-8 gap-y-4 border-t border-white/25 pt-6">
            <p className="font-bold">InterviewOS</p>
            <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-3">
              {NAV.map(({ label, href }) => (
                <a key={href} href={href} className="underline-offset-4 hover:underline">
                  {label}
                </a>
              ))}
            </nav>
          </div>
          <p className="mt-6 text-sm text-white/75">
            Product screens show sample data. Photos from Unsplash.
          </p>
        </div>
      </footer>
    </div>
  );
}
