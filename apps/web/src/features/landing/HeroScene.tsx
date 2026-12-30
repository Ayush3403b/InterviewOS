import { Mic, Video } from "lucide-react";

const SCORES = [
  { label: "Technical", value: 86 },
  { label: "Problem solving", value: 81 },
  { label: "Communication", value: 74 },
];

/** Where the face-tracking frame sits around the candidate's head. */
const CORNERS = [
  "left-0 top-0 border-l-2 border-t-2 rounded-tl-lg",
  "right-0 top-0 border-r-2 border-t-2 rounded-tr-lg",
  "bottom-0 left-0 border-b-2 border-l-2 rounded-bl-lg",
  "bottom-0 right-0 border-b-2 border-r-2 rounded-br-lg",
];

function Candidate() {
  return (
    <svg
      viewBox="0 0 480 400"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="hero-wall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9cc0ff" />
          <stop offset="1" stopColor="#4a7fe8" />
        </linearGradient>
        <linearGradient id="hero-window" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3d6" />
          <stop offset="1" stopColor="#ffd9a0" />
        </linearGradient>
      </defs>

      {/* Room: window light from the left, shelf on the right */}
      <rect width="480" height="400" fill="url(#hero-wall)" />
      <rect x="26" y="62" width="104" height="150" rx="6" fill="url(#hero-window)" />
      <path d="M78 62v150M26 136h104" stroke="#e8f0ff" strokeWidth="6" />
      <path d="M130 86l210 314H20z" fill="#fff" opacity=".1" />
      <rect x="350" y="142" width="130" height="10" rx="2" fill="#23488f" />
      <rect x="364" y="86" width="16" height="56" rx="2" fill="#f4f7ff" />
      <rect x="383" y="76" width="20" height="66" rx="2" fill="#ffb454" />
      <rect x="406" y="92" width="14" height="50" rx="2" fill="#1d3f86" />
      <path d="M440 142c-4-30-24-34-26-54 18 2 26 14 28 28 2-20 12-32 28-34-2 24-22 30-24 60z" fill="#1f8a5b" />

      {/* Hair behind, neck, jumper */}
      <path d="M170 176c-8-78 32-116 74-116s80 36 74 112c-2 40 10 62 16 82H156c8-22 16-44 14-78z" fill="#2a1a17" />
      <path d="M216 226h56v56c0 18-56 18-56 0z" fill="#b87049" />
      <path d="M216 240c16 16 40 16 56-2v18c-16 16-42 16-56 4z" fill="#9b5a38" />
      <path d="M96 400c4-74 46-104 120-124 10 20 46 20 56 0 76 20 116 50 120 124z" fill="#f4f6fb" />
      <path d="M272 276c76 20 116 50 120 124H290c14-44 6-88-18-124z" fill="#cfdaf0" />
      <path d="M208 279c12 26 60 26 72 0" fill="none" stroke="#cfdaf0" strokeWidth="7" strokeLinecap="round" />

      {/* Face */}
      <path d="M188 154c0-46 24-70 56-70s56 24 56 70c0 50-26 88-56 88s-56-38-56-88z" fill="#d08a5e" />
      <path d="M262 86c24 10 38 32 38 68 0 50-26 88-56 88 26-20 40-74 18-156z" fill="#b87049" opacity=".55" />
      <path d="M186 158c-2-52 20-84 58-84 40 0 62 32 58 84-10-26-22-42-40-54-18 18-48 26-64 26-6 8-10 18-12 28z" fill="#3a2521" />
      <path d="M206 146c8-6 18-6 25-1M257 145c8-5 18-5 25 1" fill="none" stroke="#2a1a17" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="219" cy="162" rx="5" ry="6" fill="#20120f" />
      <ellipse cx="269" cy="162" rx="5" ry="6" fill="#20120f" />
      <path d="M244 166c-3 12-6 18-1 21" fill="none" stroke="#9b5a38" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M225 204c10 11 28 11 38 0z" fill="#fff" stroke="#8d4a35" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}

/** The hero picture: a sample interview room, as the candidate would see it. */
export function HeroScene() {
  return (
    <figure
      aria-label="Sample interview: a candidate on camera, the current question, and scores for the last answer"
      className="overflow-hidden rounded-2xl bg-panel text-ink shadow-2xl shadow-black/50"
    >
      <div className="grid sm:grid-cols-[1.15fr_1fr]">
        <div className="relative min-h-72 sm:min-h-[27rem]">
          <Candidate />
          <div className="absolute left-1/2 top-[13%] h-[52%] w-[39%] -translate-x-1/2">
            {CORNERS.map((corner) => (
              <span key={corner} className={`absolute h-6 w-6 border-white ${corner}`} />
            ))}
          </div>
          <p className="absolute left-3 top-3 rounded-lg bg-ink/80 px-2.5 py-1.5 text-[13px] font-medium text-white">
            One face, looking at the screen
          </p>
          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2 text-white">
            <span className="rounded-full bg-ink/80 p-2.5">
              <Mic className="h-4 w-4" />
            </span>
            <span className="rounded-full bg-ink/80 p-2.5">
              <Video className="h-4 w-4" />
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-6 p-5 sm:p-6">
          <div>
            <p className="text-[13px] font-medium text-ink-soft">Question 3 of 5</p>
            <p className="mt-2 font-display text-lg font-semibold leading-snug">
              How would you design a rate limiter for a public API?
            </p>
            <p className="mt-3 rounded-xl bg-surface p-3 text-sm leading-relaxed text-ink-soft">
              I'd start with a token bucket for each API key, kept in Redis so every
              server shares the same count...
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold">Your last answer</p>
            <dl className="mt-3 space-y-3">
              {SCORES.map(({ label, value }) => (
                <div key={label}>
                  <div className="flex justify-between text-[13px]">
                    <dt className="text-ink-soft">{label}</dt>
                    <dd className="font-semibold">{value}</dd>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-line">
                    <div className="h-full rounded-full bg-signal" style={{ width: `${value}%` }} />
                  </div>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </figure>
  );
}
