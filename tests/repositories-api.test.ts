import {
  describe, it, expect, beforeEach, vi,
} from "vitest";

import { GET } from "../src/app/api/repositories/route";

const mockFetch = vi.fn<typeof fetch>();

function request(username = "testdeveloper") {
  return new Request(
    "http://localhost:3000/api/repositories?username=" +
      encodeURIComponent(username)
  );
}

function repo(
  name: string,
  language: string,
  bytes: number,
  stars: number,
  forks: number,
  isFork = false
) {
  return {
    name,
    url: "https://github.com/testdeveloper/" + name,
    isFork,
    stargazerCount: stars,
    forkCount: forks,

    languages: {
      totalSize: bytes,
      edges: [{
        size: bytes,
        node: {
          name: language,
          color: "#34d399",
        },
      }],
    },
  };
}

function response(
  repos: ReturnType<typeof repo>[],
  totalCount = repos.length,
  hasNextPage = false,
  endCursor: string | null = null
) {
  return Response.json({
    data: {
      user: {
        login: "testdeveloper",
        repositories: {
          totalCount,
          pageInfo: { hasNextPage, endCursor },
          nodes: repos,
        },
      },
    },
  });
}

describe("Repository Analytics API", () => {

  beforeEach(() => {
    mockFetch.mockReset();
    vi.stubEnv("GITHUB_TOKEN", "fake-test-token");
    vi.stubGlobal("fetch", mockFetch);
  });

  it("rejects empty usernames", async () => {
    expect((await GET(request(""))).status).toBe(400);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("rejects invalid usernames", async () => {
    expect(
      (await GET(request("invalid username"))).status
    ).toBe(400);
  });

  it("handles missing credentials", async () => {
    vi.stubEnv("GITHUB_TOKEN", "");

    expect((await GET(request())).status).toBe(500);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("handles zero repositories", async () => {
    mockFetch.mockResolvedValueOnce(response([]));

    const result = await GET(request());
    const data = await result.json();

    expect(result.status).toBe(200);
    expect(data.originals).toBe(0);
    expect(data.totalBytes).toBe(0);
    expect(data.languages).toEqual([]);
    expect(data.partial).toBe(false);
  });

  it("calculates total stars and forks", async () => {
    mockFetch.mockResolvedValueOnce(response([
      repo("alpha", "Python", 500, 10, 3),
      repo("beta", "Java", 500, 20, 7),
    ]));

    const data = await (await GET(request())).json();

    expect(data.stars).toBe(30);
    expect(data.forksReceived).toBe(10);
  });

  it("calculates weighted language percentages", async () => {
    mockFetch.mockResolvedValueOnce(response([
      repo("alpha", "Python", 750, 0, 0),
      repo("beta", "Java", 250, 0, 0),
    ]));

    const data = await (await GET(request())).json();

    expect(data.totalBytes).toBe(1000);
    expect(data.languages[0].name).toBe("Python");
    expect(data.languages[0].percent).toBe(75);
    expect(data.languages[1].percent).toBe(25);
  });

  it("aggregates repeated languages", async () => {
    mockFetch.mockResolvedValueOnce(response([
      repo("one", "Python", 300, 0, 0),
      repo("two", "Python", 700, 0, 0),
    ]));

    const data = await (await GET(request())).json();

    expect(data.languages).toHaveLength(1);
    expect(data.languages[0].bytes).toBe(1000);
    expect(data.languages[0].percent).toBe(100);
  });

  it("excludes forked repository statistics", async () => {
    mockFetch.mockResolvedValueOnce(response([
      repo("original", "Python", 100, 5, 2),
      repo("fork", "Java", 900, 100, 30, true),
    ]));

    const data = await (await GET(request())).json();

    expect(data.originals).toBe(1);
    expect(data.forkedRepos).toBe(1);
    expect(data.totalBytes).toBe(100);
    expect(data.stars).toBe(5);
    expect(data.forksReceived).toBe(2);
  });

  it("ranks repositories by stars", async () => {
    mockFetch.mockResolvedValueOnce(response([
      repo("small", "Python", 100, 2, 0),
      repo("large", "Java", 100, 50, 0),
    ]));

    const data = await (await GET(request())).json();

    expect(data.repositories[0].name).toBe("large");
    expect(data.repositories[1].name).toBe("small");
  });

  it("handles multiple pages of repositories", async () => {
    mockFetch
      .mockResolvedValueOnce(
        response([
          repo("first", "Python", 300, 5, 1),
        ], 2, true, "cursor-one")
      )
      .mockResolvedValueOnce(
        response([
          repo("second", "Java", 700, 8, 2),
        ], 2)
      );

    const data = await (await GET(request())).json();

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(data.analyzed).toBe(2);
    expect(data.totalBytes).toBe(1000);
    expect(data.stars).toBe(13);
    expect(data.partial).toBe(false);

    const body = JSON.parse(
      String(mockFetch.mock.calls[1][1]?.body)
    );

    expect(body.variables.cursor).toBe("cursor-one");
  });

  it("reports partial coverage after ten pages", async () => {
    for (let i = 0; i < 10; i++) {
      mockFetch.mockResolvedValueOnce(
        response([
          repo("repo-" + i, "Python", 100, 0, 0),
        ], 11, true, "cursor-" + i)
      );
    }

    const data = await (await GET(request())).json();

    expect(mockFetch).toHaveBeenCalledTimes(10);
    expect(data.analyzed).toBe(10);
    expect(data.partial).toBe(true);
  });

  it("handles missing pagination cursors", async () => {
    mockFetch.mockResolvedValueOnce(
      response([], 2, true, null)
    );

    expect((await GET(request())).status).toBe(502);
  });

  it("handles HTTP rate limiting", async () => {
    mockFetch.mockResolvedValueOnce(
      Response.json(
        { message: "Rate limit exceeded" },
        { status: 429 }
      )
    );

    expect((await GET(request())).status).toBe(429);
  });

  it("handles GraphQL rate limiting", async () => {
    mockFetch.mockResolvedValueOnce(
      Response.json({
        errors: [{ type: "RATE_LIMITED" }],
      })
    );

    expect((await GET(request())).status).toBe(429);
  });

  it("handles nonexistent profiles", async () => {
    mockFetch.mockResolvedValueOnce(
      Response.json({
        errors: [{ type: "NOT_FOUND" }],
      })
    );

    expect((await GET(request())).status).toBe(404);
  });

  it("handles network failures", async () => {
    mockFetch.mockRejectedValueOnce(
      new Error("Network failure")
    );

    expect((await GET(request())).status).toBe(502);
  });

});
