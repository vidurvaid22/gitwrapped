import { describe, it, expect } from "vitest";

import { calculatePersonality } from "../src/lib/personality";
import { calculateAnalytics } from "../src/lib/analytics";

import type { Wrapped } from "../src/components/Dashboard";

import type {
  RepositoryData,
} from "../src/components/RepositoryAnalytics";

function profile(): Wrapped {
  return {
    login: "testdeveloper",
    name: "Test Developer",
    avatarUrl: "https://example.com/avatar.png",
    bio: null,
    year: 2026,

    followers: { totalCount: 0 },
    following: { totalCount: 0 },
    repositories: { totalCount: 0 },

    analytics: calculateAnalytics([], 2026),

    contributionsCollection: {
      totalCommitContributions: 0,
      totalIssueContributions: 0,
      totalPullRequestContributions: 0,
      totalPullRequestReviewContributions: 0,

      contributionCalendar: {
        totalContributions: 0,
        weeks: [],
      },
    },
  };
}

function repos(): RepositoryData {
  return {
    login: "testdeveloper",
    publicOwned: 0,
    analyzed: 0,
    partial: false,
    originals: 0,
    forkedRepos: 0,
    stars: 0,
    forksReceived: 0,
    totalBytes: 0,
    languages: [],
    repositories: [],
  };
}

describe("Developer Personality Engine", () => {

  it("handles empty profiles", () => {
    const result = calculatePersonality(profile(), repos());

    expect(result.primary).toBeNull();
    expect(result.secondary).toBeNull();
    expect(result.limitedData).toBe(true);
  });

  it("returns seven archetypes", () => {
    const result = calculatePersonality(profile(), repos());

    expect(result.scores).toHaveLength(7);
  });

  it("identifies a specialist", () => {
    const r = repos();

    r.originals = 4;
    r.analyzed = 4;
    r.publicOwned = 4;
    r.totalBytes = 10000;

    r.languages = [
      {
        name: "Python",
        bytes: 9500,
        percent: 95,
        color: "#3572A5",
      },
      {
        name: "JavaScript",
        bytes: 500,
        percent: 5,
        color: "#f1e05a",
      },
    ];

    const result = calculatePersonality(profile(), r);

    expect(result.primary?.id).toBe("specialist");
    expect(result.primary?.score).toBe(93);
  });

  it("identifies a polyglot", () => {
    const r = repos();

    r.originals = 5;
    r.analyzed = 5;
    r.publicOwned = 5;
    r.totalBytes = 10000;

    r.languages = [
      "Python", "Java", "TypeScript", "Go", "Rust",
    ].map((name) => ({
      name,
      bytes: 2000,
      percent: 20,
      color: "#ffffff",
    }));

    const result = calculatePersonality(profile(), r);

    expect(result.primary?.id).toBe("polyglot");
    expect(result.primary?.score).toBe(100);
  });

  it("identifies a marathon coder", () => {
    const p = profile();

    p.analytics.totalContributions = 500;
    p.analytics.activeDays = 220;
    p.analytics.longestStreak = 75;
    p.analytics.averagePerActiveDay = 2.27;

    const result = calculatePersonality(p, repos());

    expect(result.primary?.id).toBe("marathon");
    expect(result.primary?.score).toBe(100);
  });

  it("identifies a burst builder", () => {
    const p = profile();

    p.analytics.totalContributions = 200;
    p.analytics.activeDays = 5;
    p.analytics.averagePerActiveDay = 40;

    p.analytics.busiestDay = {
      date: "2026-04-15",
      contributions: 65,
    };

    const result = calculatePersonality(p, repos());

    expect(result.primary?.id).toBe("burst");
    expect(result.primary?.score).toBe(100);
  });

  it("identifies a collaborator", () => {
    const p = profile();

    p.analytics.totalContributions = 150;
    p.analytics.activeDays = 90;
    p.analytics.averagePerActiveDay = 1.67;

    p.contributionsCollection.totalPullRequestContributions = 40;
    p.contributionsCollection.totalPullRequestReviewContributions = 45;
    p.contributionsCollection.totalIssueContributions = 25;

    const result = calculatePersonality(p, repos());

    expect(result.primary?.id).toBe("collaborator");
    expect(result.primary?.score).toBe(100);
  });

  it("identifies a creator", () => {
    const r = repos();

    r.originals = 30;
    r.analyzed = 30;
    r.publicOwned = 30;

    const result = calculatePersonality(profile(), r);

    expect(result.primary?.id).toBe("creator");
    expect(result.primary?.score).toBe(100);
  });

  it("identifies a weekend warrior", () => {
    const p = profile();

    p.analytics.totalContributions = 100;
    p.analytics.activeDays = 30;
    p.analytics.weekendPercentage = 90;

    p.analytics.weekdayContributions = [
      45, 2, 2, 2, 2, 2, 45,
    ];

    const result = calculatePersonality(p, repos());

    expect(result.primary?.id).toBe("weekend");
    expect(result.primary?.score).toBe(100);
  });

  it("bounds all scores between zero and 100", () => {
    const p = profile();

    p.analytics.totalContributions = 100000;
    p.analytics.activeDays = 365;
    p.analytics.longestStreak = 365;
    p.analytics.averagePerActiveDay = 273.97;

    const result = calculatePersonality(p, repos());

    for (const item of result.scores) {
      expect(item.score).toBeGreaterThanOrEqual(0);
      expect(item.score).toBeLessThanOrEqual(100);
      expect(Number.isInteger(item.score)).toBe(true);
    }
  });

  it("sorts scores in descending order", () => {
    const r = repos();

    r.originals = 10;
    r.analyzed = 12;

    const result = calculatePersonality(profile(), r);

    for (let i = 1; i < result.scores.length; i++) {
      expect(result.scores[i - 1].score)
        .toBeGreaterThanOrEqual(result.scores[i].score);
    }
  });

  it("flags limited contribution history", () => {
    const p = profile();

    p.analytics.totalContributions = 10;
    p.analytics.activeDays = 4;

    expect(
      calculatePersonality(p, repos()).limitedData
    ).toBe(true);
  });

  it("flags incomplete repository coverage", () => {
    const p = profile();
    const r = repos();

    p.analytics.totalContributions = 500;
    p.analytics.activeDays = 100;
    r.partial = true;

    expect(
      calculatePersonality(p, r).limitedData
    ).toBe(true);
  });

  it("produces deterministic classifications", () => {
    const p = profile();
    const r = repos();

    p.analytics.totalContributions = 300;
    p.analytics.activeDays = 100;

    expect(calculatePersonality(p, r)).toEqual(
      calculatePersonality(p, r)
    );
  });

});
