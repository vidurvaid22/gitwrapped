import { describe, it, expect } from "vitest";

import {
  calculateAnalytics,
  type ContributionWeek,
} from "../src/lib/analytics";

function weeks(
  entries: [string, number][]
): ContributionWeek[] {
  return [{
    contributionDays: entries.map(([date, count]) => ({
      date,
      contributionCount: count,
      color: "#34d399",
      weekday: new Date(date + "T00:00:00Z").getUTCDay(),
    })),
  }];
}

function analyze(entries: [string, number][], year = 2026) {
  return calculateAnalytics(weeks(entries), year);
}

describe("Contribution Analytics Engine", () => {

  it("handles empty contribution history", () => {
    const result = calculateAnalytics([], 2026);

    expect(result.totalContributions).toBe(0);
    expect(result.activeDays).toBe(0);
    expect(result.busiestDay).toBeNull();
    expect(result.busiestMonth).toBeNull();
    expect(result.busiestWeekday).toBeNull();
  });

  it("calculates total contributions", () => {
    const result = analyze([
      ["2026-01-01", 5],
      ["2026-01-02", 10],
      ["2026-01-03", 3],
    ]);

    expect(result.totalContributions).toBe(18);
  });

  it("counts active days", () => {
    const result = analyze([
      ["2026-01-01", 4],
      ["2026-01-02", 0],
      ["2026-01-03", 6],
    ]);

    expect(result.activeDays).toBe(2);
  });

  it("calculates consecutive streaks", () => {
    const result = analyze([
      ["2026-01-01", 1],
      ["2026-01-02", 2],
      ["2026-01-03", 3],
      ["2026-01-04", 4],
    ]);

    expect(result.longestStreak).toBe(4);
  });

  it("resets streaks on inactive days", () => {
    const result = analyze([
      ["2026-01-01", 3],
      ["2026-01-02", 0],
      ["2026-01-03", 5],
      ["2026-01-04", 6],
      ["2026-01-05", 7],
    ]);

    expect(result.longestStreak).toBe(3);
  });

  it("identifies the busiest day", () => {
    const result = analyze([
      ["2026-01-01", 5],
      ["2026-01-02", 20],
      ["2026-01-03", 8],
    ]);

    expect(result.busiestDay).toEqual({
      date: "2026-01-02",
      contributions: 20,
    });
  });

  it("identifies the busiest month", () => {
    const result = analyze([
      ["2026-01-01", 2],
      ["2026-02-01", 25],
      ["2026-03-01", 7],
    ]);

    expect(result.busiestMonth).toBe("February");
  });

  it("calculates average per active day", () => {
    const result = analyze([
      ["2026-01-01", 5],
      ["2026-01-02", 0],
      ["2026-01-03", 10],
    ]);

    expect(result.averagePerActiveDay).toBe(7.5);
  });

  it("calculates weekend percentages", () => {
    const result = analyze([
      ["2026-01-02", 5],
      ["2026-01-03", 3],
      ["2026-01-04", 2],
    ]);

    expect(result.weekendPercentage).toBe(50);
  });

  it("avoids division by zero", () => {
    const result = analyze([
      ["2026-01-01", 0],
      ["2026-01-02", 0],
    ]);

    expect(result.averagePerActiveDay).toBe(0);
    expect(result.weekendPercentage).toBe(0);
    expect(result.longestStreak).toBe(0);
  });

  it("filters dates outside the selected year", () => {
    const result = analyze([
      ["2025-12-31", 100],
      ["2026-01-01", 5],
      ["2026-01-02", 10],
      ["2027-01-01", 200],
    ]);

    expect(result.totalContributions).toBe(15);
  });

  it("handles leap years", () => {
    const result = analyze([
      ["2024-02-28", 2],
      ["2024-02-29", 4],
      ["2024-03-01", 6],
    ], 2024);

    expect(result.totalContributions).toBe(12);
    expect(result.longestStreak).toBe(3);
  });

  it("creates twelve monthly buckets", () => {
    expect(analyze([]).monthlyContributions).toHaveLength(12);
  });

  it("creates seven weekday buckets", () => {
    expect(analyze([]).weekdayContributions).toHaveLength(7);
  });

  it("sorts dates before calculating streaks", () => {
    const result = analyze([
      ["2026-01-03", 0],
      ["2026-01-01", 5],
      ["2026-01-04", 2],
      ["2026-01-02", 3],
    ]);

    expect(result.longestStreak).toBe(2);
  });

  it("handles streaks across weekly boundaries", () => {
    const result = calculateAnalytics([
      ...weeks([
        ["2026-01-02", 2],
        ["2026-01-03", 3],
      ]),
      ...weeks([
        ["2026-01-04", 1],
        ["2026-01-05", 5],
      ]),
    ], 2026);

    expect(result.longestStreak).toBe(4);
  });

  it("selects the earliest busiest day when tied", () => {
    const result = analyze([
      ["2026-01-01", 10],
      ["2026-01-02", 10],
    ]);

    expect(result.busiestDay?.date).toBe("2026-01-01");
  });

  it("maintains consistent aggregation totals", () => {
    const result = analyze([
      ["2026-01-01", 15],
      ["2026-03-05", 7],
      ["2026-08-19", 12],
      ["2026-12-25", 8],
    ]);

    const monthly = result.monthlyContributions.reduce(
      (sum, value) => sum + value, 0
    );

    const weekdays = result.weekdayContributions.reduce(
      (sum, value) => sum + value, 0
    );

    expect(monthly).toBe(42);
    expect(weekdays).toBe(42);
    expect(result.totalContributions).toBe(42);
  });

});
