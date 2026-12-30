import type { Wrapped } from "../components/Dashboard";

import type {
  RepositoryData,
} from "../components/RepositoryAnalytics";

export interface PersonalityScore {
  id: string;
  title: string;
  emoji: string;
  score: number;
  description: string;
  evidence: string[];
  color: string;
}

export interface PersonalityResult {
  primary: PersonalityScore | null;
  secondary: PersonalityScore | null;
  scores: PersonalityScore[];
  limitedData: boolean;
  summary: string;
}

// Restrict a value between 0 and 100
function clamp(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

// Convert different metrics to a common scale
function normalize(value: number, target: number): number {
  if (target <= 0) return 0;

  return Math.min((value / target) * 100, 100);
}

export function calculatePersonality(
  profile: Wrapped,
  repositories: RepositoryData
): PersonalityResult {
  const analytics = profile.analytics;
  const contributions = profile.contributionsCollection;

  const total = analytics.totalContributions;
  const activeDays = analytics.activeDays;
  const longestStreak = analytics.longestStreak;
  const average = analytics.averagePerActiveDay;
  const weekend = analytics.weekendPercentage;

  const issues = contributions.totalIssueContributions;

  const pullRequests =
    contributions.totalPullRequestContributions;

  const reviews =
    contributions.totalPullRequestReviewContributions;

  const originalRepos = repositories.originals;
  const totalRepos = repositories.analyzed;

  const languages = repositories.languages.filter(
    (language) => language.name !== "Other languages"
  );

  const topLanguage = languages[0];

  const topLanguagePercentage =
    topLanguage?.percent ?? 0;

  // Count languages representing a meaningful code share
  const significantLanguages = languages.filter(
    (language) => language.percent >= 5
  );

  const originalRatio =
    totalRepos > 0
      ? (originalRepos / totalRepos) * 100
      : 0;

  const collaborationCount =
    issues + pullRequests + reviews;

  const collaborationRatio =
    total > 0
      ? Math.min(
          (collaborationCount / total) * 100,
          100
        )
      : 0;

  // --------------------------------------------------
  // 1. THE SPECIALIST
  // --------------------------------------------------

  const specialistScore = languages.length
    ? clamp(
        topLanguagePercentage * 0.85 +
          normalize(originalRepos, 5) * 0.15
      )
    : 0;

  // --------------------------------------------------
  // 2. THE POLYGLOT
  // --------------------------------------------------

  const diversity =
    languages.length > 0
      ? 100 - topLanguagePercentage
      : 0;

  const polyglotScore = clamp(
    normalize(significantLanguages.length, 5) * 0.65 +
      normalize(diversity, 70) * 0.35
  );

  // --------------------------------------------------
  // 3. THE MARATHON CODER
  // --------------------------------------------------

  const marathonScore = clamp(
    normalize(longestStreak, 60) * 0.55 +
      normalize(activeDays, 200) * 0.45
  );

  // --------------------------------------------------
  // 4. THE BURST BUILDER
  // --------------------------------------------------

  const busiestDayContributions =
    analytics.busiestDay?.contributions ?? 0;

  const burstScore = clamp(
    normalize(average, 12) * 0.5 +
      normalize(busiestDayContributions, 30) * 0.3 +
      normalize(total, 100) * 0.2
  );

  // --------------------------------------------------
  // 5. THE COLLABORATOR
  // --------------------------------------------------

  const collaboratorScore = clamp(
    normalize(pullRequests, 30) * 0.3 +
      normalize(reviews, 30) * 0.3 +
      normalize(issues, 20) * 0.2 +
      normalize(collaborationRatio, 50) * 0.2
  );

  // --------------------------------------------------
  // 6. THE CREATOR
  // --------------------------------------------------

  const creatorScore = clamp(
    normalize(originalRepos, 15) * 0.7 +
      originalRatio * 0.3
  );

  // --------------------------------------------------
  // 7. THE WEEKEND WARRIOR
  // --------------------------------------------------

  const weekendContributions =
    (analytics.weekdayContributions[0] ?? 0) +
    (analytics.weekdayContributions[6] ?? 0);

  const weekendScore = clamp(
    normalize(weekend, 60) * 0.75 +
      normalize(weekendContributions, 40) * 0.25
  );

  // --------------------------------------------------
  // BUILD PERSONALITY OBJECTS
  // --------------------------------------------------

  const scores: PersonalityScore[] = [
    {
      id: "specialist",
      title: "The Specialist",
      emoji: "🎯",
      score: specialistScore,
      color: "#34d399",

      description: topLanguage
        ? `Your public codebase revolves around ${topLanguage.name}. You have a clear technical focus and a dominant language across your projects.`
        : "Your codebase has a concentrated technology stack.",

      evidence: [
        `${topLanguage?.name ?? "Top language"} represents ${topLanguagePercentage}% of analyzed code`,
        `${originalRepos} original repositories`,
        `${significantLanguages.length} languages account for at least 5% each`,
      ],
    },

    {
      id: "polyglot",
      title: "The Polyglot",
      emoji: "🌐",
      score: polyglotScore,
      color: "#60a5fa",

      description:
        "Your repositories span multiple programming languages, demonstrating a diverse technology stack across your projects.",

      evidence: [
        `${languages.length} detected languages`,
        `${significantLanguages.length} languages with at least 5% code share`,
        `${diversity.toFixed(1)}% of code outside your dominant language`,
      ],
    },

    {
      id: "marathon",
      title: "The Marathon Coder",
      emoji: "🔥",
      score: marathonScore,
      color: "#fb923c",

      description:
        "Your contribution history reflects sustained activity and consistent involvement throughout the year.",

      evidence: [
        `${longestStreak} consecutive active days`,
        `${activeDays} active days`,
        `${total.toLocaleString()} total contributions`,
      ],
    },

    {
      id: "burst",
      title: "The Burst Builder",
      emoji: "⚡",
      score: burstScore,
      color: "#facc15",

      description:
        "Your most active days contain substantial bursts of contributions and concentrated development activity.",

      evidence: [
        `${average} contributions per active day`,
        `${busiestDayContributions} contributions on your busiest day`,
        `${activeDays} active days`,
      ],
    },

    {
      id: "collaborator",
      title: "The Collaborator",
      emoji: "🤝",
      score: collaboratorScore,
      color: "#c084fc",

      description:
        "Your activity includes pull requests, issue discussions and code reviews, reflecting collaborative development habits.",

      evidence: [
        `${pullRequests} pull requests opened`,
        `${reviews} pull request reviews`,
        `${issues} issues opened`,
      ],
    },

    {
      id: "creator",
      title: "The Creator",
      emoji: "🛠️",
      score: creatorScore,
      color: "#2dd4bf",

      description:
        "Your GitHub portfolio emphasizes original repositories and independently initiated projects.",

      evidence: [
        `${originalRepos} original repositories`,
        `${originalRatio.toFixed(1)}% original repository share`,
        `${repositories.forkedRepos} forked repositories`,
      ],
    },

    {
      id: "weekend",
      title: "The Weekend Warrior",
      emoji: "🌙",
      score: weekendScore,
      color: "#a78bfa",

      description:
        "Weekends account for a substantial portion of your recorded GitHub contribution activity.",

      evidence: [
        `${weekend}% weekend contributions`,
        `${weekendContributions} weekend contributions`,
        `${total.toLocaleString()} total contributions`,
      ],
    },
  ];

  // Rank personalities from highest to lowest
  scores.sort((a, b) => b.score - a.score);

  // Avoid assigning personalities to empty profiles
  if (
    total === 0 &&
    originalRepos === 0 &&
    languages.length === 0
  ) {
    return {
      primary: null,
      secondary: null,
      scores,
      limitedData: true,
      summary:
        "There is not enough public activity to generate a developer personality.",
    };
  }

  const limitedData =
    total < 30 ||
    activeDays < 10 ||
    repositories.partial;

  const primary =
    scores[0]?.score > 0 ? scores[0] : null;

  const secondary =
    scores[1]?.score > 0 ? scores[1] : null;

  return {
    primary,
    secondary,
    scores,
    limitedData,

    summary: primary
      ? `${profile.login} matches ${primary.title}${
          secondary
            ? ` with elements of ${secondary.title}`
            : ""
        }.`
      : "More public activity is needed to identify a pattern.",
  };
}