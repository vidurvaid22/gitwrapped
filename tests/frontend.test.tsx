// @vitest-environment jsdom

import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";

import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
  within,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

import Home from "../src/app/page";
import Dashboard, {
  type Wrapped,
} from "../src/components/Dashboard";

import RepositoryAnalytics, {
  type RepositoryData,
} from "../src/components/RepositoryAnalytics";

import PersonalityCard from "../src/components/PersonalityCard";
import WrappedExperience from "../src/components/WrappedExperience";
import ShareCard from "../src/components/ShareCard";
import ActivityChart from "../src/components/ActivityChart";

import { calculateAnalytics } from "../src/lib/analytics";
import { toBlob } from "html-to-image";

// ----------------------------------------
// Browser and library mocks
// ----------------------------------------

vi.mock("html-to-image", () => ({
  toBlob: vi.fn(),
}));

vi.mock("motion/react", async () => {
  const actual =
    await vi.importActual<typeof import("motion/react")>(
      "motion/react"
    );

  return {
    ...actual,
    useReducedMotion: () => true,
    AnimatePresence: ({
      children,
    }: {
      children: ReactNode;
    }) => children,
  };
});

vi.mock("recharts", async () => {
  const actual =
    await vi.importActual<typeof import("recharts")>(
      "recharts"
    );

  return {
    ...actual,
    ResponsiveContainer: ({
      children,
    }: {
      children: ReactNode;
    }) => (
      <div style={{ width: 600, height: 300 }}>
        {children}
      </div>
    ),
  };
});

const fetchMock = vi.fn<typeof fetch>();

const writeText = vi.fn();
const writeImage = vi.fn();
const nativeShare = vi.fn();
const canShare = vi.fn();

const createObjectURL = vi.fn();
const revokeObjectURL = vi.fn();

function mockProperty(
  target: object,
  property: string,
  value: unknown
) {
  Object.defineProperty(target, property, {
    configurable: true,
    writable: true,
    value,
  });
}

beforeEach(() => {
  fetchMock.mockReset();

  fetchMock.mockResolvedValue(
    new Response(null, { status: 404 })
  );

  vi.stubGlobal("fetch", fetchMock);

  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );

  vi.stubGlobal(
    "ClipboardItem",
    class {
      constructor(public data: Record<string, unknown>) {}
    }
  );

  mockProperty(document, "fonts", {
    ready: Promise.resolve(),
  });

  mockProperty(navigator, "clipboard", {
    writeText,
    write: writeImage,
  });

  mockProperty(navigator, "share", nativeShare);
  mockProperty(navigator, "canShare", canShare);

  mockProperty(URL, "createObjectURL", createObjectURL);
  mockProperty(URL, "revokeObjectURL", revokeObjectURL);

  mockProperty(
    HTMLDialogElement.prototype,
    "showModal",
    function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    }
  );

  mockProperty(
    HTMLDialogElement.prototype,
    "close",
    function (this: HTMLDialogElement) {
      this.removeAttribute("open");
    }
  );

  mockProperty(
    HTMLElement.prototype,
    "setPointerCapture",
    vi.fn()
  );

  writeText.mockReset().mockResolvedValue(undefined);
  writeImage.mockReset().mockResolvedValue(undefined);
  nativeShare.mockReset().mockResolvedValue(undefined);
  canShare.mockReset().mockReturnValue(true);

  createObjectURL.mockReset().mockReturnValue("blob:gitwrapped");
  revokeObjectURL.mockReset();

  vi.mocked(toBlob).mockReset().mockResolvedValue(
    new Blob(["test-image"], { type: "image/png" })
  );

  vi.spyOn(
    HTMLAnchorElement.prototype,
    "click"
  ).mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  document.body.style.overflow = "";
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

// ----------------------------------------
// Realistic test fixtures
// ----------------------------------------

const year = 2025;

function makeProfile(empty = false): Wrapped {
  const counts = empty
    ? [0, 0, 0, 0, 0]
    : [5, 3, 8, 0, 4];

  const weeks = [
    {
      contributionDays: counts.map((count, index) => ({
        date: "2025-01-0" + (index + 1),
        contributionCount: count,
        color: count ? "#39d353" : "#ebedf0",
        weekday: (index + 3) % 7,
      })),
    },
  ];

  return {
    login: "vidurvaid22",
    name: "Vidur Vaid",
    avatarUrl: "https://avatars.githubusercontent.com/u/123?v=4",
    bio: "Building useful software.",
    year,
    followers: { totalCount: 25 },
    following: { totalCount: 12 },
    repositories: { totalCount: 7 },

    analytics: calculateAnalytics(weeks, year),

    contributionsCollection: {
      totalCommitContributions: empty ? 0 : 14,
      totalIssueContributions: empty ? 0 : 2,
      totalPullRequestContributions: empty ? 0 : 3,
      totalPullRequestReviewContributions: empty ? 0 : 1,

      contributionCalendar: {
        weeks,
        totalContributions: empty ? 0 : 20,
      },
    },
  };
}

function makeRepositories(): RepositoryData {
  return {
    login: "vidurvaid22",
    publicOwned: 7,
    analyzed: 7,
    partial: false,
    originals: 6,
    forkedRepos: 1,
    stars: 183,
    forksReceived: 49,
    totalBytes: 100000,

    languages: [
      {
        name: "Python",
        bytes: 65000,
        percent: 65,
        color: "#3572A5",
      },
      {
        name: "TypeScript",
        bytes: 30000,
        percent: 30,
        color: "#3178c6",
      },
      {
        name: "CSS",
        bytes: 5000,
        percent: 5,
        color: "#663399",
      },
    ],

    repositories: [
      {
        name: "Paperbull",
        url: "https://github.com/vidurvaid22/Paperbull",
        stars: 100,
        forks: 5,
        isFork: false,
      },
      {
        name: "GitWrapped",
        url: "https://github.com/vidurvaid22/GitWrapped",
        stars: 50,
        forks: 25,
        isFork: false,
      },
      {
        name: "RepoAware",
        url: "https://github.com/vidurvaid22/RepoAware",
        stars: 20,
        forks: 10,
        isFork: false,
      },
      {
        name: "Alpha",
        url: "https://github.com/vidurvaid22/Alpha",
        stars: 10,
        forks: 1,
        isFork: false,
      },
      {
        name: "ForkExample",
        url: "https://github.com/vidurvaid22/ForkExample",
        stars: 8,
        forks: 2,
        isFork: true,
      },
      {
        name: "Roottrace",
        url: "https://github.com/vidurvaid22/Roottrace",
        stars: 2,
        forks: 7,
        isFork: false,
      },
      {
        name: "Zebra",
        url: "https://github.com/vidurvaid22/Zebra",
        stars: 1,
        forks: 1,
        isFork: false,
      },
    ],
  };
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}

function mockSuccess() {
  fetchMock.mockImplementation(async (input) => {
    const url = String(input);

    if (url.startsWith("/api/github")) {
      return json(makeProfile());
    }

    if (url.startsWith("/api/repositories")) {
      return json(makeRepositories());
    }

    return new Response(null, { status: 404 });
  });
}

function renderPersonality() {
  return render(
    <PersonalityCard
      profile={makeProfile()}
      repositories={makeRepositories()}
    />
  );
}

function renderShare() {
  return render(
    <ShareCard
      profile={makeProfile()}
      repositories={makeRepositories()}
    />
  );
}

function openExperience() {
  render(
    <WrappedExperience
      profile={makeProfile()}
      repositories={makeRepositories()}
    />
  );

  fireEvent.click(
    screen.getByRole("button", {
      name: /play my wrapped/i,
    })
  );

  return screen.getByRole("dialog");
}

function submitSearch(username = "vidurvaid22") {
  fireEvent.change(
    screen.getByRole("textbox", {
      name: /github username/i,
    }),
    { target: { value: username } }
  );

  fireEvent.click(
    screen.getByRole("button", {
      name: /generate wrapped/i,
    })
  );
}

// ----------------------------------------
// Homepage integration tests
// ----------------------------------------

describe("Homepage", () => {
  it("renders the homepage", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", {
        name: /your year in code/i,
      })
    ).toBeInTheDocument();
  });

  it("renders the username input", () => {
    render(<Home />);

    expect(
      screen.getByLabelText("GitHub username")
    ).toBeInTheDocument();
  });

  it("disables generation for empty usernames", () => {
    render(<Home />);

    expect(
      screen.getByRole("button", {
        name: /generate wrapped/i,
      })
    ).toBeDisabled();
  });

  it("rejects whitespace-only usernames", () => {
    render(<Home />);

    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "    " },
    });

    expect(
      screen.getByRole("button", {
        name: /generate wrapped/i,
      })
    ).toBeDisabled();
  });

  it("rejects a standalone @ symbol", () => {
    render(<Home />);

    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "@" },
    });

    expect(
      screen.getByRole("button", {
        name: /generate wrapped/i,
      })
    ).toBeDisabled();
  });

  it("enables generation after typing a username", async () => {
    const user = userEvent.setup();

    render(<Home />);

    await user.type(
      screen.getByRole("textbox"),
      "vidurvaid22"
    );

    expect(
      screen.getByRole("button", {
        name: /generate wrapped/i,
      })
    ).toBeEnabled();
  });

  it("defaults to the current UTC year", () => {
    render(<Home />);

    expect(
      screen.getByLabelText("Contribution year")
    ).toHaveValue(String(new Date().getUTCFullYear()));
  });

  it("changes the selected year", () => {
    render(<Home />);

    const select = screen.getByLabelText("Contribution year");

    fireEvent.change(select, {
      target: { value: "2025" },
    });

    expect(select).toHaveValue("2025");
  });

  it("sends the selected year to the GitHub API", async () => {
    mockSuccess();

    render(<Home />);

    fireEvent.change(
      screen.getByLabelText("Contribution year"),
      { target: { value: "2025" } }
    );

    submitSearch();

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/github?username=vidurvaid22&year=2025"
    );

    await screen.findByText(/showing vidurvaid22/i);
  });

  it("removes the @ prefix and surrounding whitespace", async () => {
    mockSuccess();

    render(<Home />);

    submitSearch("  @vidurvaid22  ");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/repositories?username=vidurvaid22"
    );

    await screen.findByText(/showing vidurvaid22/i);
  });

  it("shows loading feedback while requests are pending", () => {
    fetchMock.mockImplementation(
      () => new Promise<Response>(() => {})
    );

    render(<Home />);

    submitSearch();

    expect(
      screen.getByText(/preparing your gitwrapped experience/i)
    ).toBeInTheDocument();

    expect(screen.getByRole("textbox")).toBeDisabled();
    expect(screen.getByRole("combobox")).toBeDisabled();

    expect(
      screen.getByRole("button", {
        name: /generating/i,
      })
    ).toBeDisabled();
  });

  it("renders the complete recap after successful requests", async () => {
    mockSuccess();

    render(<Home />);

    submitSearch();

    expect(
      await screen.findByText("Showing vidurvaid22 for 2025")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Repository rankings")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Personality breakdown")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Live preview")
    ).toBeInTheDocument();
  });

  it("handles profile lookup failures", async () => {
    fetchMock
      .mockResolvedValueOnce(
        json({ error: "GitHub user not found" }, 404)
      )
      .mockResolvedValueOnce(json(makeRepositories()));

    render(<Home />);

    submitSearch();

    expect(
      await screen.findByText("GitHub user not found")
    ).toBeInTheDocument();
  });

  it("preserves the dashboard when repository lookup fails", async () => {
    fetchMock
      .mockResolvedValueOnce(json(makeProfile()))
      .mockResolvedValueOnce(
        json({ error: "Rate limit reached" }, 429)
      );

    render(<Home />);

    submitSearch();

    expect(
      await screen.findByText("Repository analytics unavailable")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Active days")
    ).toBeInTheDocument();

    expect(
      screen.queryByText("Live preview")
    ).not.toBeInTheDocument();
  });

  it("rejects malformed contribution responses", async () => {
    fetchMock
      .mockResolvedValueOnce(json({}))
      .mockResolvedValueOnce(json(makeRepositories()));

    render(<Home />);

    submitSearch();

    expect(
      await screen.findByText("Contribution data is missing.")
    ).toBeInTheDocument();
  });

  it("rejects malformed repository responses", async () => {
    fetchMock
      .mockResolvedValueOnce(json(makeProfile()))
      .mockResolvedValueOnce(json({}));

    render(<Home />);

    submitSearch();

    expect(
      await screen.findByText(
        "Repository analytics data is missing."
      )
    ).toBeInTheDocument();
  });

  it("handles network failures", async () => {
    fetchMock.mockRejectedValue(
      new Error("Network unavailable")
    );

    render(<Home />);

    submitSearch();

    await waitFor(() => {
      expect(screen.getAllByRole("alert")).toHaveLength(2);
    });

    expect(screen.getByRole("textbox")).toBeEnabled();
  });

  it("provides fallback errors for unsuccessful responses", async () => {
    fetchMock
      .mockResolvedValueOnce(json({}, 500))
      .mockResolvedValueOnce(json({}, 502));

    render(<Home />);

    submitSearch();

    expect(
      await screen.findByText("Could not fetch GitHub profile.")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Could not fetch repositories.")
    ).toBeInTheDocument();
  });

  it("recovers from a failed search", async () => {
    fetchMock
      .mockResolvedValueOnce(json({ error: "Failed" }, 500))
      .mockResolvedValueOnce(json({}, 500));

    render(<Home />);

    submitSearch();

    await screen.findByText("Failed");

    mockSuccess();

    submitSearch();

    await screen.findByText("Showing vidurvaid22 for 2025");

    expect(
      screen.queryByText("Failed")
    ).not.toBeInTheDocument();
  });
});

// ----------------------------------------
// Dashboard and chart tests
// ----------------------------------------

describe("Dashboard", () => {
  it("shows the developer name", () => {
    render(<Dashboard data={makeProfile()} />);

    expect(screen.getByText("Vidur Vaid")).toBeInTheDocument();
  });

  it("renders the developer bio", () => {
    render(<Dashboard data={makeProfile()} />);

    expect(
      screen.getByText("Building useful software.")
    ).toBeInTheDocument();
  });

  it("shows the correct GitHub profile URL", () => {
    render(<Dashboard data={makeProfile()} />);

    expect(
      screen.getByRole("link", { name: /vidurvaid22/i })
    ).toHaveAttribute(
      "href",
      "https://github.com/vidurvaid22"
    );
  });

  it("shows contribution statistics", () => {
    render(<Dashboard data={makeProfile()} />);

    expect(screen.getByText("Active days")).toBeInTheDocument();
    expect(screen.getByText("Longest streak")).toBeInTheDocument();
    expect(screen.getByText("3 days")).toBeInTheDocument();
    expect(screen.getByText("Jan 3")).toBeInTheDocument();
  });

  it("shows contribution categories", () => {
    render(<Dashboard data={makeProfile()} />);

    expect(screen.getByText("Commits")).toBeInTheDocument();
    expect(screen.getByText("PR reviews")).toBeInTheDocument();
    expect(screen.getByText("Issues opened")).toBeInTheDocument();
  });

  it("handles an inactive year", () => {
    render(<Dashboard data={makeProfile(true)} />);

    expect(
      screen.getByText(/no contributions visible for 2025/i)
    ).toBeInTheDocument();

    expect(
      screen.getByText("No activity to compare.")
    ).toBeInTheDocument();
  });

  it("handles absent profile information", () => {
    const profile = makeProfile();

    profile.name = null;
    profile.bio = null;

    render(<Dashboard data={profile} />);

    expect(
      screen.getByText("vidurvaid22")
    ).toBeInTheDocument();
  });

  it("shows both activity chart headings", () => {
    render(<Dashboard data={makeProfile()} />);

    expect(screen.getByText("By month")).toBeInTheDocument();
    expect(screen.getByText("By weekday")).toBeInTheDocument();
  });

  it("renders a chart peak", () => {
    render(
      <ActivityChart
        title="Activity"
        labels={["Jan", "Feb"]}
        values={[12, 20]}
        peak="February"
      />
    );

    expect(
      screen.getByText("Peak · February")
    ).toBeInTheDocument();
  });

  it("defaults missing chart values to zero", () => {
    render(
      <ActivityChart
        title="Activity"
        labels={["Jan", "Feb"]}
        values={[10]}
        peak={null}
      />
    );

    expect(screen.getByText("Feb 0")).toBeInTheDocument();
    expect(screen.queryByText(/Peak ·/)).not.toBeInTheDocument();
  });
});

// ----------------------------------------
// Repository analytics tests
// ----------------------------------------

describe("Repository analytics", () => {
  it("renders repository statistics", () => {
    render(<RepositoryAnalytics data={makeRepositories()} />);

    expect(
      screen.getByText("Repository rankings")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Language distribution")
    ).toBeInTheDocument();
  });

  it("renders programming languages", () => {
    render(<RepositoryAnalytics data={makeRepositories()} />);

    expect(screen.getAllByText("Python").length).toBeGreaterThan(0);
    expect(screen.getByText("TypeScript")).toBeInTheDocument();
  });

  it("sorts repositories by stars initially", () => {
    render(<RepositoryAnalytics data={makeRepositories()} />);

    expect(
      screen.getAllByRole("link")[0]
    ).toHaveTextContent("Paperbull");
  });

  it("sorts by fork count", () => {
    render(<RepositoryAnalytics data={makeRepositories()} />);

    fireEvent.change(
      screen.getByLabelText("Sort repositories"),
      { target: { value: "forks" } }
    );

    expect(
      screen.getAllByRole("link")[0]
    ).toHaveTextContent("GitWrapped");
  });

  it("sorts alphabetically", () => {
    render(<RepositoryAnalytics data={makeRepositories()} />);

    fireEvent.change(
      screen.getByLabelText("Sort repositories"),
      { target: { value: "name" } }
    );

    expect(
      screen.getAllByRole("link")[0]
    ).toHaveTextContent("Alpha");
  });

  it("initially displays five repositories", () => {
    render(<RepositoryAnalytics data={makeRepositories()} />);

    expect(screen.getAllByRole("link")).toHaveLength(5);
  });

  it("expands the repository list", () => {
    render(<RepositoryAnalytics data={makeRepositories()} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: /view all 7 repositories/i,
      })
    );

    expect(screen.getAllByRole("link")).toHaveLength(7);
  });

  it("collapses the repository list", () => {
    render(<RepositoryAnalytics data={makeRepositories()} />);

    fireEvent.click(screen.getByText(/view all 7 repositories/i));
    fireEvent.click(screen.getByText(/show fewer repositories/i));

    expect(screen.getAllByRole("link")).toHaveLength(5);
  });

  it("filters forked repositories", () => {
    render(<RepositoryAnalytics data={makeRepositories()} />);

    expect(screen.getByText(/ForkExample/)).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: /include forks/i,
      })
    );

    expect(
      screen.queryByText(/ForkExample/)
    ).not.toBeInTheDocument();
  });

  it("warns about incomplete repository coverage", () => {
    const data = makeRepositories();

    data.partial = true;
    data.publicOwned = 500;

    render(<RepositoryAnalytics data={data} />);

    expect(
      screen.getByText(/showing partial repository coverage/i)
    ).toBeInTheDocument();
  });

  it("handles missing language information", () => {
    const data = makeRepositories();

    data.languages = [];
    data.totalBytes = 0;

    render(<RepositoryAnalytics data={data} />);

    expect(
      screen.getByText("No language data available.")
    ).toBeInTheDocument();

    expect(
      screen.getByText("No languages detected.")
    ).toBeInTheDocument();
  });

  it("handles an empty repository list", () => {
    const data = makeRepositories();

    data.repositories = [];
    data.publicOwned = 0;
    data.analyzed = 0;
    data.originals = 0;
    data.forkedRepos = 0;

    render(<RepositoryAnalytics data={data} />);

    expect(
      screen.getByText("No repositories to display.")
    ).toBeInTheDocument();
  });
});

// ----------------------------------------
// Developer personality tests
// ----------------------------------------

describe("Developer personality", () => {
  it("renders the personality breakdown", () => {
    renderPersonality();

    expect(
      screen.getByText("Personality breakdown")
    ).toBeInTheDocument();
  });

  it("initially displays three personality scores", () => {
    renderPersonality();

    expect(
      screen.getAllByRole("progressbar")
    ).toHaveLength(3);
  });

  it("expands all seven personalities", () => {
    renderPersonality();

    fireEvent.click(
      screen.getByRole("button", {
        name: /view all personalities/i,
      })
    );

    expect(
      screen.getAllByRole("progressbar")
    ).toHaveLength(7);
  });

  it("collapses personality scores", () => {
    renderPersonality();

    fireEvent.click(screen.getByText(/view all personalities/i));
    fireEvent.click(screen.getByText(/show fewer personalities/i));

    expect(
      screen.getAllByRole("progressbar")
    ).toHaveLength(3);
  });

  it("keeps scores within the expected range", () => {
    renderPersonality();

    fireEvent.click(screen.getByText(/view all personalities/i));

    for (const bar of screen.getAllByRole("progressbar")) {
      expect(bar).toHaveAttribute("aria-valuenow");

      const score = Number(bar.getAttribute("aria-valuenow"));

      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    }
  });

  it("ranks personalities in descending score order", () => {
    renderPersonality();

    fireEvent.click(screen.getByText(/view all personalities/i));

    const scores = screen
      .getAllByRole("progressbar")
      .map((bar) => Number(bar.getAttribute("aria-valuenow")));

    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });

  it("displays limited data warnings for partial repositories", () => {
    const repositories = makeRepositories();

    repositories.partial = true;

    render(
      <PersonalityCard
        profile={makeProfile()}
        repositories={repositories}
      />
    );

    expect(
      screen.getByText(/limited activity data/i)
    ).toBeInTheDocument();
  });
});

// ----------------------------------------
// Wrapped slideshow tests
// ----------------------------------------

describe("Wrapped experience", () => {
  it("opens the fullscreen experience", () => {
    const dialog = openExperience();

    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveTextContent("01 / 09");
  });

  it("prevents navigation before the first slide", () => {
    const dialog = openExperience();

    expect(
      within(dialog).getByRole("button", {
        name: /back/i,
      })
    ).toBeDisabled();
  });

  it("advances to the next slide", () => {
    const dialog = openExperience();

    fireEvent.click(
      within(dialog).getByRole("button", {
        name: /next/i,
      })
    );

    expect(dialog).toHaveTextContent("02 / 09");
  });

  it("returns to the previous slide", () => {
    const dialog = openExperience();

    fireEvent.click(within(dialog).getByText(/next →/i));
    fireEvent.click(within(dialog).getByText(/← back/i));

    expect(dialog).toHaveTextContent("01 / 09");
  });

  it("supports keyboard navigation", () => {
    const dialog = openExperience();

    fireEvent.keyDown(dialog, { key: "ArrowRight" });

    expect(dialog).toHaveTextContent("02 / 09");

    fireEvent.keyDown(dialog, { key: "ArrowLeft" });

    expect(dialog).toHaveTextContent("01 / 09");
  });

  it("supports direct slide navigation", () => {
    const dialog = openExperience();

    fireEvent.click(
      within(dialog).getByLabelText("Go to slide 5")
    );

    expect(dialog).toHaveTextContent("05 / 09");
  });

  it("allows every slide to be visited", () => {
    const dialog = openExperience();

    for (let index = 1; index <= 9; index++) {
      fireEvent.click(
        within(dialog).getByLabelText("Go to slide " + index)
      );

      expect(dialog).toHaveTextContent(
        String(index).padStart(2, "0") + " / 09"
      );
    }
  });

  it("hides replay on the first slide", () => {
    const dialog = openExperience();

    expect(
      within(dialog).queryByRole("button", {
        name: /replay/i,
      })
    ).not.toBeInTheDocument();
  });

  it("shows replay on the final slide", () => {
    const dialog = openExperience();

    fireEvent.click(
      within(dialog).getByLabelText("Go to slide 9")
    );

    expect(
      within(dialog).getByRole("button", {
        name: /replay/i,
      })
    ).toBeInTheDocument();
  });

  it("replays the experience from the beginning", () => {
    const dialog = openExperience();

    fireEvent.click(
      within(dialog).getByLabelText("Go to slide 9")
    );

    fireEvent.click(
      within(dialog).getByRole("button", {
        name: /replay/i,
      })
    );

    expect(dialog).toHaveTextContent("01 / 09");
  });

  it("handles horizontal trackpad gestures", () => {
    const dialog = openExperience();

    fireEvent.wheel(dialog, {
      deltaX: 100,
      deltaY: 0,
    });

    expect(dialog).toHaveTextContent("02 / 09");
  });

  it("ignores vertical scrolling", () => {
    const dialog = openExperience();

    fireEvent.wheel(dialog, {
      deltaX: 5,
      deltaY: 100,
    });

    expect(dialog).toHaveTextContent("01 / 09");
  });

  it("supports horizontal pointer swipes", () => {
    const dialog = openExperience();

    function pointer(type: string, x: number) {
      const event = new MouseEvent(type, {
        bubbles: true,
        clientX: x,
        clientY: 100,
        button: 0,
      });

      Object.defineProperty(event, "isPrimary", {
        value: true,
      });

      Object.defineProperty(event, "pointerId", {
        value: 1,
      });

      fireEvent(dialog, event);
    }

    pointer("pointerdown", 300);
    pointer("pointerup", 100);

    expect(dialog).toHaveTextContent("02 / 09");

    pointer("pointerdown", 100);
    pointer("pointerup", 300);

    expect(dialog).toHaveTextContent("01 / 09");
  });

  it("resumes and pauses playback", () => {
    const dialog = openExperience();

    fireEvent.click(
      within(dialog).getByLabelText("Resume")
    );

    expect(
      within(dialog).getByLabelText("Pause")
    ).toBeInTheDocument();

    fireEvent.click(
      within(dialog).getByLabelText("Pause")
    );

    expect(
      within(dialog).getByLabelText("Resume")
    ).toBeInTheDocument();
  });

  it("locks background scrolling while open", () => {
    openExperience();

    expect(document.body.style.overflow).toBe("hidden");
  });

  it("restores scrolling after closing", () => {
    const dialog = openExperience();

    fireEvent.click(
      within(dialog).getByLabelText("Close Wrapped")
    );

    expect(dialog).not.toHaveAttribute("open");
    expect(document.body.style.overflow).toBe("");
  });

  it("shares the final recap", async () => {
    const dialog = openExperience();

    fireEvent.click(
      within(dialog).getByLabelText("Go to slide 9")
    );

    fireEvent.click(
      within(dialog).getByRole("button", {
        name: /share wrapped/i,
      })
    );

    await waitFor(() => {
      expect(nativeShare).toHaveBeenCalled();
    });
  });
});

// ----------------------------------------
// Share card tests
// ----------------------------------------

describe("Share cards", () => {
  it("renders the live card preview", () => {
    renderShare();

    expect(screen.getByText("Live preview")).toBeInTheDocument();
  });

  it("selects square format by default", () => {
    renderShare();

    expect(
      screen.getByRole("button", { name: /square/i })
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("switches to story format", () => {
    renderShare();

    fireEvent.click(
      screen.getByRole("button", { name: /story/i })
    );

    expect(
      screen.getByRole("button", { name: /story/i })
    ).toHaveAttribute("aria-pressed", "true");

    expect(
      screen.getByRole("button", { name: /square/i })
    ).toHaveAttribute("aria-pressed", "false");
  });

  it("switches back to square format", () => {
    renderShare();

    fireEvent.click(screen.getByRole("button", { name: /story/i }));
    fireEvent.click(screen.getByRole("button", { name: /square/i }));

    expect(
      screen.getByRole("button", { name: /square/i })
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("supports all four color themes", () => {
    renderShare();

    for (const theme of [
      "Emerald",
      "Midnight",
      "Ocean",
      "Sunset",
    ]) {
      const button = screen.getByRole("button", {
        name: theme,
      });

      fireEvent.click(button);

      expect(button).toHaveAttribute("aria-pressed", "true");
    }
  });

  it("exports a square PNG with correct dimensions", async () => {
    renderShare();

    fireEvent.click(
      screen.getByRole("button", { name: /download png/i })
    );

    await screen.findByText(/your png download has started/i);

    expect(toBlob).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({
        width: 540,
        height: 540,
        pixelRatio: 2,
      })
    );

    expect(createObjectURL).toHaveBeenCalled();
  });

  it("exports a story PNG with correct dimensions", async () => {
    renderShare();

    fireEvent.click(
      screen.getByRole("button", { name: /story/i })
    );

    fireEvent.click(
      screen.getByRole("button", { name: /download png/i })
    );

    await screen.findByText(/your png download has started/i);

    expect(toBlob).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({
        width: 540,
        height: 960,
        pixelRatio: 2,
      })
    );
  });

  it("copies a PNG to the clipboard", async () => {
    renderShare();

    fireEvent.click(
      screen.getByRole("button", { name: /copy image/i })
    );

    await screen.findByText(/image copied to clipboard/i);

    expect(writeImage).toHaveBeenCalledTimes(1);
  });

  it("copies GitHub README Markdown", async () => {
    renderShare();

    fireEvent.click(
      screen.getByRole("button", {
        name: /copy github readme markdown/i,
      })
    );

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(
        "![GitWrapped 2025 for @vidurvaid22](./gitwrapped-vidurvaid22-2025-square.png)"
      );
    });
  });

  it("updates Markdown when story format is selected", async () => {
    renderShare();

    fireEvent.click(
      screen.getByRole("button", { name: /story/i })
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: /copy github readme markdown/i,
      })
    );

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(
        expect.stringContaining(
          "gitwrapped-vidurvaid22-2025-story.png"
        )
      );
    });
  });

  it("handles PNG generation failures", async () => {
    vi.mocked(toBlob).mockResolvedValueOnce(null);

    vi.spyOn(console, "error").mockImplementation(() => {});

    renderShare();

    fireEvent.click(
      screen.getByRole("button", { name: /download png/i })
    );

    expect(
      await screen.findByText(/could not generate the card/i)
    ).toBeInTheDocument();

    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it("handles denied Markdown clipboard permissions", async () => {
    writeText.mockRejectedValueOnce(new Error("Denied"));

    renderShare();

    fireEvent.click(
      screen.getByRole("button", {
        name: /copy github readme markdown/i,
      })
    );

    expect(
      await screen.findByText(/unable to copy markdown/i)
    ).toBeInTheDocument();
  });

  it("handles unavailable image clipboard support", async () => {
    mockProperty(navigator, "clipboard", {
      writeText,
    });

    renderShare();

    fireEvent.click(
      screen.getByRole("button", { name: /copy image/i })
    );

    expect(
      await screen.findByText(/image copying is unavailable/i)
    ).toBeInTheDocument();
  });

  it("shares through the native share interface", async () => {
    renderShare();

    fireEvent.click(
      screen.getByRole("button", { name: /^share/i })
    );

    expect(
      await screen.findByText(/shared successfully/i)
    ).toBeInTheDocument();

    expect(nativeShare).toHaveBeenCalledWith(
      expect.objectContaining({
        files: expect.any(Array),
      })
    );
  });

  it("downloads when native sharing is unavailable", async () => {
    canShare.mockReturnValue(false);

    renderShare();

    fireEvent.click(
      screen.getByRole("button", { name: /^share/i })
    );

    expect(
      await screen.findByText(/native sharing is unavailable/i)
    ).toBeInTheDocument();

    expect(createObjectURL).toHaveBeenCalled();
    expect(nativeShare).not.toHaveBeenCalled();
  });

  it("handles native sharing errors", async () => {
    nativeShare.mockRejectedValueOnce(
      new Error("Sharing failed")
    );

    renderShare();

    fireEvent.click(
      screen.getByRole("button", { name: /^share/i })
    );

    expect(
      await screen.findByText(/unable to open sharing/i)
    ).toBeInTheDocument();
  });
});
