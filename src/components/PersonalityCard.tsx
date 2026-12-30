"use client";

import { useState } from "react";

import type { Wrapped } from "./Dashboard";

import type {
  RepositoryData,
} from "./RepositoryAnalytics";

import {
  calculatePersonality,
} from "../lib/personality";

interface Props {
  profile: Wrapped;
  repositories: RepositoryData;
}

export default function PersonalityCard({
  profile,
  repositories,
}: Props) {
  const [showAll, setShowAll] = useState(false);

  const result = calculatePersonality(
    profile,
    repositories
  );

  const {
    primary,
    secondary,
    scores,
    limitedData,
  } = result;

  if (!primary) {
    return (
      <section className="mt-10 rounded-3xl border border-[#25322e] bg-[#101916] p-8 text-center">
        <h2 className="text-2xl font-bold text-white">
          Developer personality
        </h2>

        <p className="mt-3 text-zinc-400">
          {result.summary}
        </p>
      </section>
    );
  }

  return (
    <section className="mt-12 space-y-5">

      {/* Section heading */}
      <div>
        <p className="mb-2 font-mono text-xs uppercase tracking-[0.2em] text-emerald-400">
          Developer DNA
        </p>

        <h2 className="text-3xl font-bold tracking-tight text-white">
          Your developer personality.
        </h2>
      </div>

      {/* Primary personality */}
      <div
        className="relative overflow-hidden rounded-3xl border p-6 sm:p-10"
        style={{
          background: `linear-gradient(
            135deg,
            ${primary.color}20,
            #101916 65%
          )`,
          borderColor: `${primary.color}55`,
        }}
      >
        {/* Decorative background glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full opacity-10 blur-3xl"
          style={{
            backgroundColor: primary.color,
          }}
        />

        <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">

          <div className="max-w-xl">

            <div className="mb-5 text-6xl">
              {primary.emoji}
            </div>

            <p
              className="mb-2 font-mono text-xs uppercase tracking-[0.2em]"
              style={{ color: primary.color }}
            >
              Primary archetype
            </p>

            <h3 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
              {primary.title}
            </h3>

            <p className="mt-5 text-base leading-7 text-zinc-300">
              {primary.description}
            </p>

            {/* Secondary personality */}
            {secondary && (
              <div className="mt-6 inline-flex flex-wrap items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2">

                <span className="text-lg">
                  {secondary.emoji}
                </span>

                <span className="text-sm text-zinc-300">
                  Also matches {secondary.title}
                </span>

                <span
                  className="text-sm font-bold"
                  style={{
                    color: secondary.color,
                  }}
                >
                  {secondary.score}/100
                </span>
              </div>
            )}
          </div>

          {/* Circular match score */}
          <div className="flex w-full shrink-0 justify-center md:w-auto">

            <div className="relative h-44 w-44">

              <svg
                viewBox="0 0 120 120"
                className="h-full w-full -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="none"
                  stroke="#25322e"
                  strokeWidth="8"
                />

                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="none"
                  stroke={primary.color}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 50}
                  strokeDashoffset={
                    2 *
                    Math.PI *
                    50 *
                    (1 - primary.score / 100)
                  }
                  className="transition-all duration-1000"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">

                <span
                  className="text-5xl font-bold"
                  style={{
                    color: primary.color,
                  }}
                >
                  {primary.score}
                </span>

                <span className="mt-1 text-xs uppercase tracking-widest text-zinc-400">
                  Match / 100
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Supporting evidence */}
        <div className="relative mt-8 border-t border-white/10 pt-6">

          <h4 className="mb-4 text-sm font-semibold text-white">
            Why you received this personality
          </h4>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">

            {primary.evidence.map((item, index) => (
              <div
                key={index}
                className="rounded-xl border border-white/5 bg-black/20 p-4"
              >
                <div
                  className="mb-3 h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: primary.color,
                  }}
                />

                <p className="text-sm leading-6 text-zinc-300">
                  {item}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Limited data notice */}
      {limitedData && (
        <div className="rounded-2xl border border-amber-900/60 bg-amber-950/20 p-4">

          <p className="text-sm font-medium text-amber-300">
            Limited activity data
          </p>

          <p className="mt-1 text-sm leading-6 text-zinc-400">
            This profile has limited contribution history or
            incomplete repository coverage. Your classification
            may change as more activity becomes available.
          </p>
        </div>
      )}

      {/* Personality breakdown */}
      <div className="rounded-2xl border border-[#25322e] bg-[#101916] p-6">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <h3 className="text-lg font-semibold text-white">
            Personality breakdown
          </h3>

          <span className="text-xs text-zinc-400">
            7 developer archetypes
          </span>
        </div>

        <div className="mt-6 space-y-6">

          {scores
            .slice(0, showAll ? scores.length : 3)
            .map((personality) => (
              <div key={personality.id}>

                <div className="mb-2 flex items-center justify-between gap-3">

                  <div className="flex items-center gap-3">
                    <span className="text-xl">
                      {personality.emoji}
                    </span>

                    <span className="text-sm font-medium text-white">
                      {personality.title}
                    </span>
                  </div>

                  <span
                    className="text-sm font-semibold"
                    style={{
                      color: personality.color,
                    }}
                  >
                    {personality.score}/100
                  </span>
                </div>

                {/* Score progress bar */}
                <div
                  role="progressbar"
                  aria-label={personality.title}
                  aria-valuenow={personality.score}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-2.5 overflow-hidden rounded-full bg-[#25322e]"
                >
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${personality.score}%`,
                      backgroundColor: personality.color,
                    }}
                  />
                </div>

              </div>
            ))}
        </div>

        <button
          type="button"
          onClick={() => setShowAll(!showAll)}
          aria-expanded={showAll}
          className="mt-7 w-full cursor-pointer rounded-xl border border-[#33443b] py-3 text-sm font-medium text-emerald-400 transition hover:bg-emerald-950/50"
        >
          {showAll
            ? "Show fewer personalities ↑"
            : "View all personalities ↓"}
        </button>
      </div>

      <p className="text-center text-xs leading-5 text-zinc-500">
        Based on {profile.year} contribution activity and
        current public repository data. Match scores use
        transparent, rule-based calculations for entertainment.
      </p>

    </section>
  );
}