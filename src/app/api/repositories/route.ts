// Current public repository and language analytics

const query = `
  query Repositories($login: String!, $cursor: String) {
    user(login: $login) {
      login

      repositories(
        first: 50
        after: $cursor
        privacy: PUBLIC
        ownerAffiliations: [OWNER]
        orderBy: {field: NAME, direction: ASC}
      ) {
        totalCount

        pageInfo {
          hasNextPage
          endCursor
        }

        nodes {
          name
          url
          isFork
          stargazerCount
          forkCount

          languages(
            first: 100
            orderBy: {field: SIZE, direction: DESC}
          ) {
            totalSize

            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
    }
  }
`;

type Repo = {
  name: string;
  url: string;
  isFork: boolean;
  stargazerCount: number;
  forkCount: number;

  languages: {
    totalSize: number;

    edges: {
      size: number;
      node: {
        name: string;
        color: string | null;
      };
    }[];
  };
};

type Result = {
  errors?: {
    type?: string;
  }[];

  data?: {
    user: {
      login: string;

      repositories: {
        totalCount: number;
        nodes: Repo[];

        pageInfo: {
          hasNextPage: boolean;
          endCursor: string | null;
        };
      };
    } | null;
  };
};

// Calculate repository and language statistics
function summarize(repos: Repo[]) {
  const languages = new Map<
    string,
    {
      bytes: number;
      color: string;
    }
  >();

  let totalBytes = 0;
  let others = 0;
  let originals = 0;
  let stars = 0;
  let forksReceived = 0;

  for (const repo of repos) {
    // Exclude forked repositories from language analysis
    if (repo.isFork) continue;

    originals++;
    stars += repo.stargazerCount;
    forksReceived += repo.forkCount;
    totalBytes += repo.languages.totalSize;

    let classified = 0;

    for (const { size, node } of repo.languages.edges) {
      const previous = languages.get(node.name);

      languages.set(node.name, {
        bytes: (previous?.bytes ?? 0) + size,
        color: node.color ?? "#8d9b95",
      });

      classified += size;
    }

    others += Math.max(
      0,
      repo.languages.totalSize - classified
    );
  }

  // Convert the language Map into an array
  const distribution = Array.from(
    languages,
    ([name, value]) => ({
      name,
      ...value,
    })
  );

  if (others) {
    distribution.push({
      name: "Other languages",
      bytes: others,
      color: "#87919a",
    });
  }

  return {
    originals,
    forkedRepos: repos.length - originals,
    stars,
    forksReceived,
    totalBytes,

    // Sort languages by code size
    languages: distribution
      .sort((a, b) => b.bytes - a.bytes)
      .map((item) => ({
        ...item,
        percent: totalBytes
          ? Number(
              ((100 * item.bytes) / totalBytes).toFixed(2)
            )
          : 0,
      })),

    // Rank repositories by stars
    repositories: repos
      .map((repo) => ({
        name: repo.name,
        url: repo.url,
        isFork: repo.isFork,
        stars: repo.stargazerCount,
        forks: repo.forkCount,
      }))
      .sort(
        (a, b) =>
          b.stars - a.stars ||
          a.name.localeCompare(b.name)
      ),
  };
}

// Reusable error response
function fail(error: string, status: number) {
  return Response.json({ error }, { status });
}

// Main API endpoint
export async function GET(request: Request) {
  const login = new URL(request.url)
    .searchParams.get("username")
    ?.trim();

  if (!login || !/^[a-z0-9-]{1,39}$/i.test(login)) {
    return fail("Invalid GitHub username", 400);
  }

  const token = process.env.GITHUB_TOKEN;

  if (!token) {
    return fail("Missing GitHub token", 500);
  }

  const repos: Repo[] = [];

  let cursor: string | null = null;
  let total = 0;
  let owner = login;

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    20000
  );

  try {
    // Pagination: retrieve up to 500 repositories
    for (let page = 0; page < 10; page++) {
      const response: Response = await fetch(
        "https://api.github.com/graphql",
        {
          method: "POST",

          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            query,
            variables: {
              login,
              cursor,
            },
          }),

          cache: "no-store",
          signal: controller.signal,
        }
      );

      // Handle rate limits
      if (
        response.status === 429 ||
        (response.headers.get("x-ratelimit-remaining") === "0" &&
          !response.ok)
      ) {
        return fail(
          "GitHub rate limit reached. Try again later.",
          429
        );
      }

      if (!response.ok) {
        return fail("GitHub request failed", 502);
      }

      const result: Result = await response.json();

      // Handle GraphQL errors
      if (result.errors?.length) {
        const type = result.errors[0].type;

        if (type === "NOT_FOUND" && !result.data?.user) {
          return fail("GitHub user not found", 404);
        }

        if (type === "RATE_LIMITED") {
          return fail("GitHub rate limit reached", 429);
        }

        return fail(
          "Could not read repository data",
          502
        );
      }

      const user = result.data?.user;

      if (!user) {
        return fail("GitHub user not found", 404);
      }

      owner = user.login;

      const group = user.repositories;

      total = group.totalCount;

      repos.push(...group.nodes);

      // Stop when all repositories have been retrieved
      if (!group.pageInfo.hasNextPage) break;

      cursor = group.pageInfo.endCursor;

      if (!cursor) {
        return fail("Missing GitHub page cursor", 502);
      }
    }

    // Return processed repository analytics
    return Response.json({
      login: owner,
      publicOwned: total,
      analyzed: repos.length,
      partial: repos.length < total,
      ...summarize(repos),
    });
  } catch {
    return controller.signal.aborted
      ? fail("GitHub timed out", 504)
      : fail("Could not load repositories", 502);
  } finally {
    clearTimeout(timeout);
  }
}