// @vitest-environment jsdom

import {
  describe, it, expect, afterEach,
} from "vitest";

import {
  render, screen, cleanup,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import Heatmap from "../src/components/Heatmap";

import type {
  ContributionWeek,
} from "../src/lib/analytics";

afterEach(cleanup);

const weeks: ContributionWeek[] = [{
  contributionDays: [
    {
      date: "2026-01-01",
      contributionCount: 5,
      color: "#34d399",
      weekday: 4,
    },
    {
      date: "2026-01-02",
      contributionCount: 0,
      color: "#ebedf0",
      weekday: 5,
    },
    {
      date: "2026-01-03",
      contributionCount: 1,
      color: "#34d399",
      weekday: 6,
    },
  ],
}];

describe("Contribution Heatmap", () => {

  it("renders the calendar heading", () => {
    render(<Heatmap weeks={weeks} year={2026} />);

    expect(
      screen.getByRole("heading", {
        name: "Contribution calendar",
      })
    ).toBeInTheDocument();
  });

  it("renders one button per day", () => {
    render(<Heatmap weeks={weeks} year={2026} />);

    expect(screen.getAllByRole("button")).toHaveLength(3);
  });

  it("renders accessible contribution labels", () => {
    render(<Heatmap weeks={weeks} year={2026} />);

    expect(
      screen.getByRole("button", {
        name: "2026-01-01 · 5 contributions",
      })
    ).toBeInTheDocument();
  });

  it("displays a selected contribution count", async () => {
    const user = userEvent.setup();

    render(<Heatmap weeks={weeks} year={2026} />);

    await user.click(
      screen.getByRole("button", {
        name: "2026-01-01 · 5 contributions",
      })
    );

    expect(
      screen.getByText("2026-01-01 · 5 contributions")
    ).toBeInTheDocument();
  });

  it("handles zero contribution days", async () => {
    const user = userEvent.setup();

    render(<Heatmap weeks={weeks} year={2026} />);

    await user.click(
      screen.getByRole("button", {
        name: "2026-01-02 · 0 contributions",
      })
    );

    expect(
      screen.getByText("2026-01-02 · 0 contributions")
    ).toBeInTheDocument();
  });

  it("uses singular contribution wording", () => {
    render(<Heatmap weeks={weeks} year={2026} />);

    expect(
      screen.getByRole("button", {
        name: "2026-01-03 · 1 contribution",
      })
    ).toBeInTheDocument();
  });

  it("supports keyboard navigation", async () => {
    const user = userEvent.setup();

    render(<Heatmap weeks={weeks} year={2026} />);

    await user.tab();

    expect(
      screen.getByRole("button", {
        name: "2026-01-01 · 5 contributions",
      })
    ).toHaveFocus();
  });

  it("excludes dates from other years", () => {
    render(<Heatmap weeks={weeks} year={2025} />);

    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("handles empty contribution histories", () => {
    render(<Heatmap weeks={[]} year={2026} />);

    expect(
      screen.getByText("Contribution calendar")
    ).toBeInTheDocument();

    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("updates details on hover", async () => {
    const user = userEvent.setup();

    render(<Heatmap weeks={weeks} year={2026} />);

    await user.hover(
      screen.getByRole("button", {
        name: "2026-01-03 · 1 contribution",
      })
    );

    expect(
      screen.getByText("2026-01-03 · 1 contribution")
    ).toBeInTheDocument();
  });

});
