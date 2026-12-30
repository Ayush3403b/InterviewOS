import { useState } from "react";
import { ArrowUpRight, Check } from "lucide-react";

const SAMPLES = [
  {
    kind: "Technical",
    question: "Why might a database query be slow even with an index?",
    answer:
      "The index might not match the filter. If I index (city, age) but only filter by age, the database can't use it well, so it scans the table.",
    score: 82,
    good: "Gives a concrete example of column order, which shows real understanding.",
    next: "Mention how you'd confirm it, such as reading the query plan.",
  },
  {
    kind: "Behavioral",
    question: "Tell me about a time you disagreed with a teammate.",
    answer:
      "We disagreed about rewriting a service. I suggested we time-box a prototype first. It showed the rewrite wasn't needed, so we fixed the slow part instead.",
    score: 76,
    good: "Clear situation, action and result, without blaming anyone.",
    next: "Say what the outcome meant for the team or the users.",
  },
  {
    kind: "Coding",
    question: "Find the first character in a string that doesn't repeat.",
    answer:
      "Count every character in one pass, then walk the string again and return the first one with a count of 1. That's linear time.",
    score: 88,
    good: "Right approach, with the time cost stated up front.",
    next: "Cover the case where every character repeats.",
  },
  {
    kind: "System design",
    question: "Design a link shortener that handles heavy read traffic.",
    answer:
      "Store the short code and URL in a key-value store, put a cache in front because reads dominate, and create codes from a counter in base 62.",
    score: 79,
    good: "Spots that reads dominate and designs around it.",
    next: "Explain how the counter works across several servers.",
  },
];

/** Lets a visitor see the kind of feedback each interview type gives. */
export function SampleFeedback() {
  const [selected, setSelected] = useState(0);
  const sample = SAMPLES[selected];

  return (
    <div>
      <div role="group" aria-label="Interview type" className="flex flex-wrap gap-2">
        {SAMPLES.map(({ kind }, index) => (
          <button
            key={kind}
            type="button"
            aria-pressed={index === selected}
            onClick={() => setSelected(index)}
            className={`min-h-11 rounded-full px-5 text-sm font-semibold transition ${
              index === selected
                ? "bg-ink text-white"
                : "bg-surface text-ink-soft hover:bg-line hover:text-ink"
            }`}
          >
            {kind}
          </button>
        ))}
      </div>

      <div
        aria-live="polite"
        className="mt-6 grid overflow-hidden rounded-2xl border border-line lg:grid-cols-[1.3fr_1fr]"
      >
        <div className="p-6 sm:p-8">
          <h3 className="text-xl font-semibold leading-snug sm:text-2xl">{sample.question}</h3>
          <p className="mt-5 text-[13px] font-semibold text-ink-soft">Candidate's answer</p>
          <p className="mt-1.5 max-w-prose leading-relaxed lg:min-h-28">{sample.answer}</p>
        </div>
        <div className="bg-surface p-6 sm:p-8">
          <p className="font-display text-5xl font-semibold">
            {sample.score}
            <span className="text-lg text-ink-soft"> / 100</span>
          </p>
          <ul className="mt-5 space-y-4 text-[15px] leading-relaxed">
            <li className="flex gap-3">
              <Check className="mt-1 h-4 w-4 shrink-0 text-live" />
              {sample.good}
            </li>
            <li className="flex gap-3">
              <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-signal" />
              {sample.next}
            </li>
          </ul>
        </div>
      </div>
      <p className="mt-3 text-[13px] text-ink-soft">
        Sample answers and scores, to show the kind of feedback you get.
      </p>
    </div>
  );
}
