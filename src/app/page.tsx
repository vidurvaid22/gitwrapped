"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

import Dashboard, {
  type Wrapped,
} from "../components/Dashboard";

import RepositoryAnalytics, {
  type RepositoryData,
} from "../components/RepositoryAnalytics";

import PersonalityCard from "../components/PersonalityCard";

import WrappedExperience from "../components/WrappedExperience";

import ShareCard from "../components/ShareCard";

import styles from "../components/Wrapped.module.css";

export default function Home() {
  const currentYear = new Date().getUTCFullYear();

  const [year, setYear] = useState(currentYear);

  const [username, setUsername] = useState("");

  const [profile, setProfile] =
    useState<Wrapped | null>(null);

  const [repoData, setRepoData] =
    useState<RepositoryData | null>(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [repoError, setRepoError] = useState("");

  // Reset the application
  function resetDashboard() {
    if (loading) return;

    setUsername("");
    setYear(currentYear);
    setProfile(null);
    setRepoData(null);
    setError("");
    setRepoError("");
  }

  // Retrieve contribution data
  async function fetchProfile(
    login: string,
    selectedYear: number
  ): Promise<Wrapped> {
    const params = new URLSearchParams({
      username: login,
      year: String(selectedYear),
    });

    const response = await fetch(
      `/api/github?${params}`
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data?.error || "Could not fetch GitHub profile."
      );
    }

    if (
      !data?.analytics ||
      !data?.contributionsCollection?.contributionCalendar?.weeks
    ) {
      throw new Error(
        "Contribution data is missing."
      );
    }

    return data;
  }

  // Retrieve repository statistics
  async function fetchRepositories(
    login: string
  ): Promise<RepositoryData> {
    const params = new URLSearchParams({
      username: login,
    });

    const response = await fetch(
      `/api/repositories?${params}`
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data?.error || "Could not fetch repositories."
      );
    }

    if (
      !Array.isArray(data?.languages) ||
      !Array.isArray(data?.repositories)
    ) {
      throw new Error(
        "Repository analytics data is missing."
      );
    }

    return data;
  }

  // Generate GitWrapped
  async function generate(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const login = username.trim().replace(/^@/, "");

    if (!login || loading) return;

    setLoading(true);
    setError("");
    setRepoError("");
    setProfile(null);
    setRepoData(null);

    try {
      const [profileResult, repositoryResult] =
        await Promise.allSettled([
          fetchProfile(login, year),
          fetchRepositories(login),
        ]);

      if (profileResult.status === "fulfilled") {
        setProfile(profileResult.value);
      } else {
        setError(
          profileResult.reason instanceof Error
            ? profileResult.reason.message
            : "Unable to retrieve GitHub profile."
        );
      }

      if (repositoryResult.status === "fulfilled") {
        setRepoData(repositoryResult.value);
      } else {
        setRepoError(
          repositoryResult.reason instanceof Error
            ? repositoryResult.reason.message
            : "Unable to retrieve repository data."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.shell}>

      <div className={styles.wrap}>

        {/* Navigation */}

        <header className={styles.top}>

          <Link
            href="/"
            className={styles.logo}
            onClick={resetDashboard}
          >
            Git<span>Wrapped</span>
          </Link>

          <span className={styles.kicker}>
            GitHub / Annual recap
          </span>

        </header>

        {/* Landing page */}

        <section
          className={
            profile || repoData
              ? styles.compact
              : styles.intro
          }
        >

          {!profile && !repoData && (
            <>

              <div
                className={styles.signal}
                aria-hidden="true"
              >
                {Array.from({ length: 33 }, (_, i) => (
                  <i
                    key={i}
                    style={{
                      height: Math.round(
                        14 +
                        60 * Math.sin(i / 5) ** 2 +
                        (i * 13) % 32
                      ),
                    }}
                  />
                ))}
              </div>

              <h1>
                Your year <span>in code.</span>
              </h1>

              <p>
                Discover your coding patterns, favorite
                languages and developer personality.
              </p>

            </>
          )}

          {/* Search form */}

          <form
            onSubmit={generate}
            className={styles.form}
          >

            <input
              aria-label="GitHub username"
              placeholder="GitHub username"
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="none"
              disabled={loading}
              value={username}
              maxLength={40}
              onChange={(event) =>
                setUsername(event.target.value)
              }
            />

            <select
              aria-label="Contribution year"
              disabled={loading}
              value={year}
              onChange={(event) =>
                setYear(Number(event.target.value))
              }
            >

              {Array.from(
                { length: currentYear - 2007 },
                (_, i) => (
                  <option
                    key={i}
                    value={currentYear - i}
                  >
                    {currentYear - i}
                  </option>
                )
              )}

            </select>

            <button
              type="submit"
              disabled={
                loading ||
                !username.trim().replace(/^@/, "")
              }
            >
              {loading
                ? "Generating..."
                : "Generate Wrapped →"}
            </button>

          </form>

          {error && (
            <p
              role="alert"
              className={styles.error}
            >
              {error}
            </p>
          )}

        </section>

        {/* Loading state */}

        {loading && (
          <div
            role="status"
            className="mt-10 flex flex-col items-center justify-center gap-4"
          >

            <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-emerald-950 border-t-emerald-400" />

            <p className="text-sm text-zinc-400">
              Preparing your GitWrapped experience...
            </p>

          </div>
        )}

        {/* Accessibility */}

        <div
          role="status"
          className={styles.sr}
        >
          {profile
            ? `Showing ${profile.login} for ${profile.year}`
            : ""}
        </div>

        {/* Animated Wrapped experience */}

        {profile && repoData && (
          <WrappedExperience
            key={`wrapped-${profile.login}-${profile.year}`}
            profile={profile}
            repositories={repoData}
          />
        )}

        {/* Contribution analytics */}

        {profile && (
          <Dashboard data={profile} />
        )}

        {/* Developer personality */}

        {profile && repoData && (
          <PersonalityCard
            key={`${profile.login}-${profile.year}`}
            profile={profile}
            repositories={repoData}
          />
        )}

        {/* Repository error handling */}

        {repoError && (
          <div
            role="alert"
            className="mt-8 rounded-2xl border border-red-900 bg-red-950/30 p-5 text-sm text-red-300"
          >

            <p className="font-semibold">
              Repository analytics unavailable
            </p>

            <p className="mt-2">
              {repoError}
            </p>

          </div>
        )}

        {/* Repository analytics */}

        {repoData && (
          <RepositoryAnalytics
            key={repoData.login}
            data={repoData}
          />
        )}

        {/* NEW: Downloadable sharing cards */}

        {profile && repoData && (
          <ShareCard
            key={`share-${profile.login}-${profile.year}`}
            profile={profile}
            repositories={repoData}
          />
        )}

        {/* Footer */}

        {(profile || repoData) && (
          <footer className="mt-14 border-t border-[#25322e] py-8 text-center">

            <p className="text-sm text-zinc-500">
              Built with Next.js, TypeScript and GitHub GraphQL
            </p>

            <a
              href="https://github.com/vidurvaid22/gitwrapped"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-block text-sm text-emerald-400 hover:underline"
            >
              View on GitHub ↗
            </a>

          </footer>
        )}

      </div>

    </main>
  );
}