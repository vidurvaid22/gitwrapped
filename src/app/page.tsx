"use client";

import { useState, type FormEvent } from "react";
import Dashboard, { type Wrapped } from "../components/Dashboard";
import styles from "../components/Wrapped.module.css";

export default function Home() {
  const currentYear = new Date().getUTCFullYear();
  const [year, setYear] = useState(currentYear);
  const [username, setUsername] = useState("");
  const [profile, setProfile] = useState<Wrapped | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const login = username.trim().replace(/^@/, "");
    if (!login || loading) return;
    setError("");
    setLoading(true);
    setProfile(null);
    try {
      const params = new URLSearchParams({ username: login, year: String(year) });
      const response = await fetch(`/api/github?${params}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || "Could not fetch this profile.");
      if (!data?.analytics || !data?.contributionsCollection?.contributionCalendar?.weeks) {
        throw new Error("Contribution data is missing. Check your GitHub API route.");
      }
      setProfile(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.shell}>
      <div className={styles.wrap}>
        <header className={styles.top}>
          <a href="/" className={styles.logo}>Git<span>Wrapped</span></a>
          <span className={styles.kicker}>GitHub / Annual recap</span>
        </header>
        <section className={profile ? styles.compact : styles.intro}>
          {!profile && (
            <>
              <div className={styles.signal} aria-hidden="true">
                {Array.from({ length: 33 }, (_, i) => (
                  <i key={i} style={{ height: Math.round(14 + 60 * Math.sin(i / 5) ** 2 + (i * 13) % 32) }} />
                ))}
              </div>
              <h1>Your year <span>in code.</span></h1>
              <p>Find your busiest days, longest streak and contribution patterns.</p>
            </>
          )}
          <form onSubmit={generate} className={styles.form}>
            <input aria-label="GitHub username" placeholder="GitHub username"
              spellCheck={false} autoComplete="off" autoCapitalize="none"
              disabled={loading} value={username} maxLength={100}
              onChange={e => setUsername(e.target.value)} />
            <select aria-label="Contribution year" disabled={loading} value={year}
              onChange={e => setYear(Number(e.target.value))}>
              {Array.from({length: currentYear - 2007}, (_, i) => (
                <option key={i} value={currentYear-i}>{currentYear-i}</option>
              ))}
            </select>
            <button disabled={loading || !username.trim().replace(/^@/, "")}>
              {loading ? "Loading…" : "Generate Wrapped →"}
            </button>
          </form>
          {error && <p role="alert" className={styles.error}>{error}</p>}
        </section>
        <div role="status" className={styles.sr}>
          {loading ? "Fetching contributions" : profile ? `Showing ${profile.login} for ${profile.year}` : ""}
        </div>
        {profile && <Dashboard data={profile} />}
      </div>
    </main>
  );
}
