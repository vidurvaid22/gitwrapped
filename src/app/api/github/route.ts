export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const username = searchParams.get("username");

  if (!username) {
    return Response.json(
      { error: "Username is required" },
      { status: 400 }
    );
  }

  const query = `
    query ($username: String!) {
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
      }
    }
  `;

  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query,
      variables: { username },
    }),
  });

  const result = await response.json();

  if (!response.ok || result.errors) {
    return Response.json(
      { error: "Failed to fetch GitHub profile" },
      { status: 502 }
    );
  }

  return Response.json(result.data.user);
}