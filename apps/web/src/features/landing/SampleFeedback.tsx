import { useState } from "react";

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
    <div className="grid gap-8 lg:grid-cols-[1fr_1.35fr] lg:gap-14">
      <div role="group" aria-label="Sample question" className="divide-y divide-ink/15 border-y border-ink/15">
        {SAMPLES.map(({ kind, question }, index) => (
          <button
            key={kind}
            type="button"
            aria-pressed={index === selected}
            onClick={() => setSelected(index)}
            className={`block w-full py-4 text-left transition-colors ${
              index === selected ? "text-ink" : "text-ink-soft hover:text-ink"
            }`}
          >
            <span className={`text-sm ${index === selected ? "font-semibold text-signal-strong" : ""}`}>
              {kind}
            </span>
            <span className={`mt-0.5 block text-lg leading-snug ${index === selected ? "font-semibold" : ""}`}>
              {question}
            </span>
          </button>
        ))}
      </div>

      <div aria-live="polite" className="lg:pt-4">
        <p className="text-xl leading-relaxed sm:text-2xl sm:leading-relaxed">“{sample.answer}”</p>
        <div className="mt-8 grid gap-6 sm:grid-cols-[auto_1fr] sm:gap-10">
          <p className="font-display text-6xl font-bold leading-none text-signal-strong">
            {sample.score}
            <span className="block pt-2 text-sm font-medium text-ink-soft">out of 100</span>
          </p>
          <dl className="space-y-4 leading-relaxed">
            <div>
              <dt className="font-semibold">What worked</dt>
              <dd className="text-ink-soft">{sample.good}</dd>
            </div>
            <div>
              <dt className="font-semibold">What to add</dt>
              <dd className="text-ink-soft">{sample.next}</dd>
            </div>
          </dl>
        </div>
        <p className="mt-6 text-sm text-ink-soft">A sample answer and score, to show the kind of feedback you get.</p>
      </div>
    </div>
  );
}
