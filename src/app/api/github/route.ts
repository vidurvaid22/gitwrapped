export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const username = searchParams.get("username")?.trim();
  const currentYear = new Date().getUTCFullYear();
  const year = Number(
    searchParams.get("year") ?? currentYear
  );

  if (!username) {
    return Response.json(
      { error: "Username is required" },
      { status: 400 }
    );
  }

  if (!Number.isInteger(year) || year < 2008 || year > currentYear) {
    return Response.json(
      { error: "Invalid year" },
      { status: 400 }
    );
  }

  const from = `${year}-01-01T00:00:00Z`;

  const to =
    year === currentYear
      ? new Date().toISOString()
      : `${year}-12-31T23:59:59Z`;

  const query = `
    query (
      $username: String!
      $from: DateTime!
      $to: DateTime!
    ) {
      user(login: $username) {
        login
        name
        avatarUrl
        bio

        followers {
          totalCount
        }

        following {
          totalCount
        }

        repositories(privacy: PUBLIC) {
          totalCount
        }

        contributionsCollection(from: $from, to: $to) {
          totalCommitContributions
          totalIssueContributions
          totalPullRequestContributions
          totalPullRequestReviewContributions

          contributionCalendar {
            totalContributions

            weeks {
              contributionDays {
                date
                contributionCount
                color
                weekday
              }
            }
          }
        }
      }
    }
  `;

  try {
    const response = await fetch(
      "https://api.github.com/graphql",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query,
          variables: {
            username,
            from,
            to,
          },
        }),
        cache: "no-store",
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return Response.json(
        { error: "GitHub API request failed" },
        { status: 502 }
      );
    }

    if (result.errors?.[0]?.type === "NOT_FOUND") {
      return Response.json(
        { error: "GitHub user not found" },
        { status: 404 }
      );
    }

    if (result.errors?.length) {
      console.error("GraphQL errors:", result.errors);

      return Response.json(
        { error: "Failed to retrieve GitHub data" },
        { status: 502 }
      );
    }

    if (!result.data?.user) {
      return Response.json(
        { error: "GitHub user not found" },
        { status: 404 }
      );
    }

    return Response.json({
      ...result.data.user,
      year,
    });
  } catch {
    return Response.json(
      { error: "Unable to connect to GitHub" },
      { status: 502 }
    );
  }
}