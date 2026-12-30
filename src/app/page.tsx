"use client";

import { useState } from "react";

export default function Home() {
  const [username, setUsername] = useState("");

  function handleGenerate() {
    alert(`Generating Wrapped for ${username}`);
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-black px-6 text-white">

      <h1 className="text-5xl font-bold tracking-tight sm:text-7xl">
        Git<span className="text-green-400">Wrapped</span>
      </h1>

      <p className="mt-4 text-xl text-gray-400">
        Your year in code.
      </p>

      <div className="mt-10 flex w-full max-w-md flex-col gap-4">

        <input
          type="text"
          placeholder="Enter your GitHub username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="rounded-xl border border-gray-700 bg-zinc-900 px-5 py-4 text-white outline-none focus:border-green-400"
        />

        <button
          onClick={handleGenerate}
          disabled={!username.trim()}
          className="rounded-xl bg-green-400 py-4 font-semibold text-black transition hover:bg-green-300 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Generate Wrapped →
        </button>

      </div>
    </main>
  );
}