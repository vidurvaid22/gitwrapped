"use client";

import { useState } from "react";
import {
  PieChart,
  Pie,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface Language {
  name: string;
  bytes: number;
  color: string;
  percent: number;
}

interface Repository {
  name: string;
  url: string;
  isFork: boolean;
  stars: number;
  forks: number;
}

export interface RepositoryData {
  login: string;
  publicOwned: number;
  analyzed: number;
  partial: boolean;
  originals: number;
  forkedRepos: number;
  stars: number;
  forksReceived: number;
  totalBytes: number;
  languages: Language[];
  repositories: Repository[];
}

interface Props {
  data: RepositoryData;
}

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 B";

  const units = ["B", "KB", "MB", "GB", "TB"];

  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );

  return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${
    units[index]
  }`;
}

export default function RepositoryAnalytics({ data }: Props) {
  const [showAll, setShowAll] = useState(false);

  const [sortBy, setSortBy] = useState<
    "stars" | "forks" | "name"
  >("stars");

  const [includeForks, setIncludeForks] = useState(true);

  const topLanguage = data.languages[0];

  const chartData = data.languages.map((language) => ({
    name: language.name,
    value: language.bytes,
    fill: language.color,
    percent: language.percent,
  }));

  const sortedRepositories = [...data.repositories]
    .filter((repo) => includeForks || !repo.isFork)
    .sort((a, b) => {
      if (sortBy === "name") {
        return a.name.localeCompare(b.name);
      }

      if (sortBy === "forks") {
        return b.forks - a.forks || a.name.localeCompare(b.name);
      }

      return b.stars - a.stars || a.name.localeCompare(b.name);
    });

  const visibleRepositories = showAll
    ? sortedRepositories
    : sortedRepositories.slice(0, 5);

  const stats = [
    {
      title: "Original repositories",
      value: data.originals,
      description: "Owned, non-fork repositories",
    },
    {
      title: "Forked repositories",
      value: data.forkedRepos,
      description: "Forks you created",
    },
    {
      title: "Stars received",
      value: data.stars,
      description: "Across original repositories",
    },
    {
      title: "Forks received",
      value: data.forksReceived,
      description: "Across original repositories",
    },
  ];

  return (
    <section className="mt-12 space-y-5">

      {/* Section header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-2 font-mono text-xs uppercase tracking-[0.2em] text-emerald-400">
            Repository intelligence
          </p>

          <h2 className="text-3xl font-bold tracking-tight text-white">
            Your codebase.
          </h2>

          <p className="mt-2 text-sm text-zinc-400">
            Current public repository and language statistics.
          </p>
        </div>

        <div className="rounded-full border border-emerald-900 bg-emerald-950/50 px-4 py-2 text-xs text-emerald-300">
          {data.analyzed} of {data.publicOwned} repositories analyzed
        </div>
      </div>

      {/* Partial coverage warning */}
      {data.partial && (
        <div className="rounded-xl border border-yellow-800 bg-yellow-950/30 p-4 text-sm text-yellow-300">
          Showing partial repository coverage. Statistics are
          calculated from {data.analyzed} analyzed repositories.
        </div>
      )}

      {/* Repository statistics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.title}
            className="rounded-2xl border border-[#25322e] bg-[#101916] p-5 transition-colors hover:border-emerald-700"
          >
            <p className="text-sm font-medium text-zinc-300">
              {stat.title}
            </p>

            <h3 className="mt-3 text-3xl font-bold tracking-tight text-white">
              {stat.value.toLocaleString()}
            </h3>

            <p className="mt-2 text-xs text-zinc-400">
              {stat.description}
            </p>
          </div>
        ))}
      </div>

      {/* Language analytics */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">

        {/* Donut chart */}
        <div className="min-w-0 rounded-2xl border border-[#25322e] bg-[#101916] p-6">

          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-semibold text-white">
              Language distribution
            </h3>

            <span className="text-sm text-emerald-400">
              {data.languages.length} language categories
            </span>
          </div>

          {chartData.length > 0 ? (
            <>
              <div className="relative mt-5 h-[290px] w-full">

                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius="65%"
                      outerRadius="90%"
                      paddingAngle={0}
                      stroke="#101916"
                      strokeWidth={1}
                      isAnimationActive={true}
                    />

                    <Tooltip
                      formatter={(value) =>
                        formatBytes(Number(value))
                      }
                      contentStyle={{
                        backgroundColor: "#101916",
                        border: "1px solid #33443b",
                        borderRadius: "12px",
                        color: "#ffffff",
                      }}
                      itemStyle={{
                        color: "#ffffff",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                {/* Donut center */}
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">

                  <p className="max-w-[150px] truncate text-lg font-bold text-white">
                    {topLanguage?.name}
                  </p>

                  <p className="mt-1 text-2xl font-bold text-emerald-400">
                    {topLanguage?.percent}%
                  </p>

                  <p className="mt-1 text-xs text-zinc-400">
                    Top language
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#25322e] pt-4">
                <span className="text-sm text-zinc-400">
                  Total analyzed code
                </span>

                <span className="font-semibold text-white">
                  {formatBytes(data.totalBytes)}
                </span>
              </div>
            </>
          ) : (
            <div className="flex h-[290px] items-center justify-center text-sm text-zinc-400">
              No language data available.
            </div>
          )}
        </div>

        {/* Language breakdown */}
        <div className="min-w-0 rounded-2xl border border-[#25322e] bg-[#101916] p-6">
          <h3 className="text-lg font-semibold text-white">
            Technology breakdown
          </h3>

          <p className="mt-2 text-sm text-zinc-400">
            Weighted by code size across original repositories.
          </p>

          <div className="mt-6 max-h-[320px] space-y-5 overflow-y-auto pr-2">

            {data.languages.length === 0 && (
              <p className="text-sm text-zinc-400">
                No languages detected.
              </p>
            )}

            {data.languages.map((language) => (
              <div key={language.name}>

                <div className="mb-2 flex items-center justify-between gap-3">

                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{
                        backgroundColor: language.color,
                      }}
                    />

                    <span className="truncate text-sm font-medium text-white">
                      {language.name}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span className="hidden text-xs text-zinc-500 sm:inline">
                      {formatBytes(language.bytes)}
                    </span>

                    <span className="text-sm font-semibold text-zinc-200">
                      {language.percent}%
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="h-2 overflow-hidden rounded-full bg-[#25322e]">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${language.percent}%`,
                      backgroundColor: language.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Repository rankings */}
      <div className="rounded-2xl border border-[#25322e] bg-[#101916] p-6">

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>
            <h3 className="text-lg font-semibold text-white">
              Repository rankings
            </h3>

            <p className="mt-1 text-sm text-zinc-400">
              Explore your public repositories.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">

            <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-300">
              <input
                type="checkbox"
                checked={includeForks}
                onChange={(event) =>
                  setIncludeForks(event.target.checked)
                }
                className="accent-emerald-400"
              />
              Include forks
            </label>

            <select
              aria-label="Sort repositories"
              value={sortBy}
              onChange={(event) =>
                setSortBy(
                  event.target.value as "stars" | "forks" | "name"
                )
              }
              className="rounded-xl border border-[#33443b] bg-[#14211b] px-4 py-2 text-sm text-white outline-none focus:border-emerald-400"
            >
              <option value="stars">Most stars</option>
              <option value="forks">Most forks</option>
              <option value="name">Alphabetical</option>
            </select>
          </div>
        </div>

        <div className="mt-6 divide-y divide-[#25322e]">

          {visibleRepositories.length === 0 && (
            <p className="py-8 text-center text-zinc-400">
              No repositories to display.
            </p>
          )}

          {visibleRepositories.map((repo, index) => (
            <a
              key={repo.url}
              href={repo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-wrap items-center justify-between gap-4 rounded-lg px-2 py-5 transition-colors hover:bg-emerald-950/30"
            >

              <div className="flex min-w-0 items-center gap-4">

                <span className="font-mono text-sm text-zinc-500">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <div className="min-w-0">
                  <p className="break-all font-semibold text-white transition-colors group-hover:text-emerald-400">
                    {repo.name} ↗
                  </p>

                  <p className="mt-1 text-xs text-zinc-400">
                    {repo.isFork
                      ? "Forked repository"
                      : "Original repository"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-6 text-sm">

                <span className="text-zinc-300">
                  <span className="mr-1 text-amber-400">★</span>
                  {repo.stars.toLocaleString()} stars
                </span>

                <span className="text-zinc-400">
                  {repo.forks.toLocaleString()} forks
                </span>
              </div>

            </a>
          ))}
        </div>

        {sortedRepositories.length > 5 && (
          <button
            type="button"
            onClick={() => setShowAll(!showAll)}
            className="mt-5 w-full cursor-pointer rounded-xl border border-[#33443b] py-3 text-sm font-medium text-emerald-400 transition hover:bg-emerald-950/50"
          >
            {showAll
              ? "Show fewer repositories"
              : `View all ${sortedRepositories.length} repositories`}
          </button>
        )}
      </div>

      <p className="text-center text-xs leading-5 text-zinc-500">
        Repository statistics reflect current public repositories.
        Language percentages represent code size and exclude forks.
        They do not measure individual authorship or time spent coding.
      </p>

    </section>
  );
}