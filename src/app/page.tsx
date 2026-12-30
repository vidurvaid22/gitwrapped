"use client";

import { useState } from "react";
import Image from "next/image";

interface GitHubProfile {
  login: string;
  name: string | null;
  avatarUrl: string;
  bio: string | null;
  followers: {
    totalCount: number;
  };
  following: {
    totalCount: number;
  };
  repositories: {
    totalCount: number;
  };
}

export default function Home() {
  const [username, setUsername] = useState("");
  const [profile, setProfile] = useState<GitHubProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleGenerate() {
    if (!username.trim() || loading) return;

    setLoading(true);
    setError("");
    setProfile(null);

    try {
      const response = await fetch(
        `/api/github?username=${encodeURIComponent(username.trim())}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to fetch profile");
      }

      if (!data?.login) {
        throw new Error("GitHub user not found");
      }

      setProfile(data);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-black px-6 py-12 text-white">

      {/* Header */}
      <h1 className="text-5xl font-bold tracking-tight sm:text-7xl">
        Git<span className="text-green-400">Wrapped</span>
      </h1>

      <p className="mt-4 text-xl text-gray-400">
        Your year in code.
      </p>

      {/* Username input and generate button */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          handleGenerate();
        }}
        className="mt-10 flex w-full max-w-md flex-col gap-4"
      >
        <input
          type="text"
          placeholder="Enter your GitHub username"
          aria-label="GitHub username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          disabled={loading}
          autoComplete="off"
          spellCheck={false}
          className="rounded-xl border border-gray-700 bg-zinc-900 px-5 py-4 text-white outline-none transition focus:border-green-400 disabled:opacity-60"
        />

        <button
          type="submit"
          disabled={!username.trim() || loading}
          className="cursor-pointer rounded-xl bg-green-400 py-4 font-semibold text-black transition hover:bg-green-300 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? "Fetching GitHub data..." : "Generate Wrapped →"}
        </button>
      </form>

      {/* Error message */}
      {error && (
        <p role="alert" className="mt-6 text-red-400">
          {error}
        </p>
      )}

      {/* GitHub profile card */}
      {profile && (
        <div className="mt-8 w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center">

          {/* Profile picture */}
          <Image
            src={profile.avatarUrl}
            alt={`${profile.login}'s avatar`}
            width={96}
            height={96}
            unoptimized
            className="mx-auto rounded-full border-2 border-green-400"
          />

          {/* Name and username */}
          <h2 className="mt-4 text-2xl font-bold">
            {profile.name || profile.login}
          </h2>

          <a
            href={`https://github.com/${profile.login}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-green-400 hover:underline"
          >
            @{profile.login}
          </a>

          {/* Bio */}
          {profile.bio && (
            <p className="mt-3 text-sm text-gray-400">
              {profile.bio}
            </p>
          )}

          {/* Profile statistics */}
          <div className="mt-6 grid grid-cols-3 gap-4 border-t border-zinc-800 pt-6">

            <div>
              <p className="text-2xl font-bold">
                {profile.repositories.totalCount.toLocaleString()}
              </p>
              <p className="text-xs text-gray-400 sm:text-sm">
                Repositories
              </p>
            </div>

            <div>
              <p className="text-2xl font-bold">
                {profile.followers.totalCount.toLocaleString()}
              </p>
              <p className="text-xs text-gray-400 sm:text-sm">
                Followers
              </p>
            </div>

            <div>
              <p className="text-2xl font-bold">
                {profile.following.totalCount.toLocaleString()}
              </p>
              <p className="text-xs text-gray-400 sm:text-sm">
                Following
              </p>
            </div>

          </div>
        </div>
      )}
    </main>
  );
}