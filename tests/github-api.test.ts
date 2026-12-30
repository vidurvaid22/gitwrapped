import {
  describe, it, expect, beforeEach, vi,
} from "vitest";

import { GET } from "../src/app/api/github/route";

const mockFetch = vi.fn<typeof fetch>();

function request(query = "") {
  return new Request(
    "http://localhost:3000/api/github" + query
  );
}

function githubResponse() {
  return {
    data: {
      user: {
        login: "testdeveloper",
        name: "Test Developer",
        avatarUrl: "https://example.com/avatar.png",
        bio: null,

        followers: { totalCount: 10 },
        following: { totalCount: 5 },
        repositories: { totalCount: 4 },

        contributionsCollection: {
          totalCommitContributions: 8,
          totalIssueContributions: 1,
          totalPullRequestContributions: 1,
          totalPullRequestReviewContributions: 0,

          contributionCalendar: {
            totalContributions: 10,
            weeks: [{
              contributionDays: [
                {
                  date: "2024-01-01",
                  contributionCount: 4,
                  color: "#34d399",
                  weekday: 1,
                },
                {
                  date: "2024-01-02",
                  contributionCount: 6,
                  color: "#34d399",
                  weekday: 2,
                },
              ],
            }],
          },
        },
      },
    },
  };
}

describe("GitHub Profile API", () => {

  beforeEach(() => {
    mockFetch.mockReset();
    vi.stubEnv("GITHUB_TOKEN", "fake-test-token");
    vi.stubGlobal("fetch", mockFetch);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("rejects missing usernames", async () => {
    const response = await GET(request());

    expect(response.status).toBe(400);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("rejects whitespace usernames", async () => {
    const response = await GET(request("?username=%20%20"));

    expect(response.status).toBe(400);
  });

  it("rejects years before 2008", async () => {
    const response = await GET(
      request("?username=test&year=2000")
    );

    expect(response.status).toBe(400);
  });

  it("rejects future years", async () => {
    const future = new Date().getUTCFullYear() + 1;

    const response = await GET(
      request("?username=test&year=" + future)
    );

    expect(response.status).toBe(400);
  });

  it("rejects non-numeric years", async () => {
    const response = await GET(
      request("?username=test&year=hello")
    );

    expect(response.status).toBe(400);
  });

  it("handles missing credentials", async () => {
    vi.stubEnv("GITHUB_TOKEN", "");

    const response = await GET(request("?username=test"));

    expect(response.status).toBe(500);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("retrieves a valid profile", async () => {
    mockFetch.mockResolvedValueOnce(
      Response.json(githubResponse())
    );

    const response = await GET(
      request("?username=testdeveloper&year=2024")
    );

    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.login).toBe("testdeveloper");
    expect(data.year).toBe(2024);
    expect(data.followers.totalCount).toBe(10);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("integrates with the analytics engine", async () => {
    mockFetch.mockResolvedValueOnce(
      Response.json(githubResponse())
    );

    const response = await GET(
      request("?username=testdeveloper&year=2024")
    );

    const data = await response.json();

    expect(data.analytics.totalContributions).toBe(10);
    expect(data.analytics.activeDays).toBe(2);
    expect(data.analytics.longestStreak).toBe(2);
    expect(data.analytics.averagePerActiveDay).toBe(5);
  });

  it("sends the correct GraphQL date range", async () => {
    mockFetch.mockResolvedValueOnce(
      Response.json(githubResponse())
    );

    await GET(
      request("?username=testdeveloper&year=2024")
    );

    const body = JSON.parse(
      String(mockFetch.mock.calls[0][1]?.body)
    );

    expect(body.variables.username).toBe("testdeveloper");
    expect(body.variables.from).toBe("2024-01-01T00:00:00Z");
    expect(body.variables.to).toBe("2024-12-31T23:59:59Z");
  });

  it("handles nonexistent users", async () => {
    mockFetch.mockResolvedValueOnce(
      Response.json({
        errors: [{ type: "NOT_FOUND" }],
      })
    );

    const response = await GET(request("?username=unknown"));

    expect(response.status).toBe(404);
  });

  it("handles null users", async () => {
    mockFetch.mockResolvedValueOnce(
      Response.json({ data: { user: null } })
    );

    const response = await GET(request("?username=unknown"));

    expect(response.status).toBe(404);
  });

  it("handles GitHub server errors", async () => {
    mockFetch.mockResolvedValueOnce(
      Response.json(
        { message: "Server error" },
        { status: 500 }
      )
    );

    const response = await GET(request("?username=test"));

    expect(response.status).toBe(502);
  });

  it("handles GraphQL errors", async () => {
    mockFetch.mockResolvedValueOnce(
      Response.json({
        errors: [{ type: "INTERNAL" }],
      })
    );

    const response = await GET(request("?username=test"));

    expect(response.status).toBe(502);
  });

  it("handles network failures", async () => {
    mockFetch.mockRejectedValueOnce(
      new Error("Network unavailable")
    );

    const response = await GET(request("?username=test"));

    expect(response.status).toBe(502);
  });

  it("does not expose API credentials", async () => {
    mockFetch.mockResolvedValueOnce(
      Response.json(githubResponse())
    );

    const response = await GET(
      request("?username=testdeveloper&year=2024")
    );

    expect(await response.text())
      .not.toContain("fake-test-token");
  });

});
