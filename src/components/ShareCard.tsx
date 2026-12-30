"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import { toBlob } from "html-to-image";

import type { Wrapped } from "./Dashboard";

import type {
  RepositoryData,
} from "./RepositoryAnalytics";

import {
  calculatePersonality,
} from "../lib/personality";

interface Props {
  profile: Wrapped;
  repositories: RepositoryData;
}

type CardFormat = "square" | "story";

const THEMES = [
  {
    name: "Emerald",
    accent: "#5fffb0",
    background: "#06140e",
    secondary: "#12492f",
    muted: "#a1c8b4",
  },
  {
    name: "Midnight",
    accent: "#b49aff",
    background: "#100923",
    secondary: "#402577",
    muted: "#c0b4dd",
  },
  {
    name: "Ocean",
    accent: "#60ddff",
    background: "#041321",
    secondary: "#0d4265",
    muted: "#a2c8dd",
  },
  {
    name: "Sunset",
    accent: "#ffad72",
    background: "#210b10",
    secondary: "#702634",
    muted: "#e1b5ac",
  },
];

export default function ShareCard({
  profile,
  repositories,
}: Props) {
  const cardRef = useRef<HTMLDivElement>(null);

  const previewRef = useRef<HTMLDivElement>(null);

  const [themeIndex, setThemeIndex] = useState(0);

  const [format, setFormat] =
    useState<CardFormat>("square");

  const [scale, setScale] = useState(0.6);

  const [busy, setBusy] = useState(false);

  const [message, setMessage] = useState("");

  const [avatar, setAvatar] = useState<{
    url: string;
    data: string;
  } | null>(null);

  const theme = THEMES[themeIndex];

  const analytics = profile.analytics;

  const personality = calculatePersonality(
    profile,
    repositories
  );

  const primary = personality.primary;

  const topLanguage = repositories.languages[0];

  const isStory = format === "story";

  const cardWidth = 540;

  const cardHeight = isStory ? 960 : 540;

  const avatarData =
    avatar?.url === profile.avatarUrl
      ? avatar.data
      : "";

  const filename =
    `gitwrapped-${profile.login}-${profile.year}-${format}.png`;

  const months = [
    "J", "F", "M", "A",
    "M", "J", "J", "A",
    "S", "O", "N", "D",
  ];

  const maxMonth = Math.max(
    1,
    ...analytics.monthlyContributions
  );

  // Automatically resize the preview
  useEffect(() => {
    const container = previewRef.current;

    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      const width = entries[0].contentRect.width;

      const maxScale = isStory ? 0.68 : 1;

      setScale(
        Math.min(width / cardWidth, maxScale)
      );
    });

    observer.observe(container);

    return () => observer.disconnect();
  }, [isStory]);

  // Convert the GitHub avatar to a local data URL
  useEffect(() => {
    const controller = new AbortController();

    async function loadAvatar() {
      try {
        const response = await fetch(
          profile.avatarUrl,
          {
            signal: controller.signal,
            credentials: "omit",
          }
        );

        if (!response.ok) {
          throw new Error("Avatar unavailable");
        }

        const blob = await response.blob();

        if (!blob.type.startsWith("image/")) {
          throw new Error("Invalid avatar");
        }

        const reader = new FileReader();

        reader.onloadend = () => {
          if (
            !controller.signal.aborted &&
            typeof reader.result === "string"
          ) {
            setAvatar({
              url: profile.avatarUrl,
              data: reader.result,
            });
          }
        };

        reader.readAsDataURL(blob);
      } catch {
        // Fall back to the username initial
      }
    }

    loadAvatar();

    return () => controller.abort();
  }, [profile.avatarUrl]);

  // Generate high-resolution PNG data
  async function generateImage(): Promise<Blob> {
    const card = cardRef.current;

    if (!card) {
      throw new Error("Card preview unavailable.");
    }

    await document.fonts.ready;

    const blob = await toBlob(card, {
      pixelRatio: 2,
      width: cardWidth,
      height: cardHeight,
      backgroundColor: theme.background,
      cacheBust: false,
      skipFonts: true,
      style: {
        transform: "none",
        margin: "0",
      },
    });

    if (!blob) {
      throw new Error("Unable to generate image.");
    }

    return blob;
  }

  // Download generated image
  function saveBlob(blob: Blob) {
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 10000);
  }

  async function downloadCard() {
    if (busy) return;

    setBusy(true);
    setMessage("");

    try {
      const blob = await generateImage();

      saveBlob(blob);

      setMessage("Your PNG download has started!");
    } catch (error) {
      console.error(error);

      setMessage(
        "Could not generate the card. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  // Copy PNG directly to clipboard
  async function copyImage() {
    if (busy) return;

    setBusy(true);
    setMessage("");

    try {
      if (
        !navigator.clipboard?.write ||
        typeof ClipboardItem === "undefined"
      ) {
        throw new Error("Clipboard unavailable");
      }

      const item = new ClipboardItem({
        "image/png": generateImage(),
      });

      await navigator.clipboard.write([item]);

      setMessage("Image copied to clipboard!");
    } catch {
      setMessage(
        "Image copying is unavailable. Use Download PNG instead."
      );
    } finally {
      setBusy(false);
    }
  }

  // Native image sharing
  async function shareImage() {
    if (busy) return;

    setBusy(true);
    setMessage("");

    try {
      const blob = await generateImage();

      const file = new File(
        [blob],
        filename,
        {
          type: "image/png",
        }
      );

      if (
        navigator.share &&
        navigator.canShare?.({
          files: [file],
        })
      ) {
        await navigator.share({
          title: `My GitWrapped ${profile.year}`,
          text: `My year in code — @${profile.login}`,
          files: [file],
        });

        setMessage("Shared successfully!");
      } else {
        saveBlob(blob);

        setMessage(
          "Native sharing is unavailable. Your card was downloaded instead."
        );
      }
    } catch (error) {
      if (
        error instanceof Error &&
        error.name === "AbortError"
      ) {
        return;
      }

      setMessage(
        "Unable to open sharing. Download the PNG instead."
      );
    } finally {
      setBusy(false);
    }
  }

  // Generate README Markdown snippet
  async function copyMarkdown() {
    const markdown =
      `![GitWrapped ${profile.year} for @${profile.login}](./${filename})`;

    try {
      await navigator.clipboard.writeText(markdown);

      setMessage(
        "Markdown copied! Upload the downloaded PNG beside your README.md."
      );
    } catch {
      setMessage(
        "Unable to copy Markdown in this browser."
      );
    }
  }

  const stats = [
    {
      label: "ACTIVE DAYS",
      value: analytics.activeDays.toLocaleString("en-US"),
    },
    {
      label: "BEST STREAK",
      value: `${analytics.longestStreak}d`,
    },
    {
      label: "COMMITS",
      value:
        profile.contributionsCollection
          .totalCommitContributions.toLocaleString("en-US"),
    },
    {
      label: "PULL REQUESTS",
      value:
        profile.contributionsCollection
          .totalPullRequestContributions.toLocaleString("en-US"),
    },
  ];

  return (
    <section className="mt-14">

      {/* Header */}

      <div className="mb-6">
        <p className="mb-2 font-mono text-xs uppercase tracking-[0.2em] text-emerald-400">
          Share your story
        </p>

        <h2 className="text-3xl font-bold tracking-tight text-white">
          Your year. Your card.
        </h2>

        <p className="mt-2 text-sm text-zinc-400">
          Customize and export your GitWrapped recap.
        </p>
      </div>

      <div className="grid min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-2">

        {/* Live preview */}

        <div className="min-w-0 rounded-3xl border border-[#25322e] bg-[#101916] p-4 sm:p-6">

          <div className="mb-5 flex items-center justify-between">

            <span className="text-sm font-semibold text-white">
              Live preview
            </span>

            <span className="text-xs text-zinc-400">
              {isStory
                ? "1080 × 1920"
                : "1080 × 1080"}
            </span>

          </div>

          <div
            ref={previewRef}
            className="relative w-full overflow-hidden"
            style={{
              height: cardHeight * scale,
            }}
          >

            {/* Preview scaling wrapper */}

            <div
              style={{
                width: cardWidth,
                height: cardHeight,
                position: "absolute",
                top: 0,
                left: "50%",
                transform: `translateX(-50%) scale(${scale})`,
                transformOrigin: "top center",
              }}
            >

              {/* Actual exportable PNG card */}

              <div
                ref={cardRef}
                style={{
                  width: cardWidth,
                  height: cardHeight,
                  position: "relative",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  boxSizing: "border-box",
                  padding: isStory
                    ? "58px 36px"
                    : "28px 32px",
                  fontFamily: "Arial, sans-serif",
                  backgroundColor: theme.background,
                  backgroundImage: `
                    radial-gradient(
                      circle at 100% 0%,
                      ${theme.secondary},
                      transparent 58%
                    )
                  `,
                  color: "#ffffff",
                  borderRadius: "22px",
                }}
              >

                {/* Top branding */}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >

                  <div
                    style={{
                      fontSize: 24,
                      fontWeight: 900,
                      letterSpacing: "-1.5px",
                    }}
                  >
                    Git
                    <span style={{ color: theme.accent }}>
                      Wrapped
                    </span>
                  </div>

                  <div
                    style={{
                      fontSize: 15,
                      fontWeight: 700,
                      letterSpacing: "3px",
                      color: theme.accent,
                    }}
                  >
                    {profile.year}
                  </div>

                </div>

                {/* GitHub profile */}

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 13,
                  }}
                >

                  <div
                    style={{
                      width: isStory ? 68 : 46,
                      height: isStory ? 68 : 46,
                      borderRadius: "50%",
                      backgroundColor: theme.secondary,
                      backgroundImage: avatarData
                        ? `url("${avatarData}")`
                        : "none",
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                      border: `2px solid ${theme.accent}`,
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                      fontSize: 23,
                      fontWeight: 800,
                      flexShrink: 0,
                    }}
                  >
                    {!avatarData &&
                      profile.login.charAt(0).toUpperCase()}
                  </div>

                  <div
                    style={{
                      minWidth: 0,
                      flex: 1,
                    }}
                  >
                    <div
                      style={{
                        fontSize: isStory ? 25 : 19,
                        fontWeight: 700,
                        overflow: "hidden",
                        whiteSpace: "nowrap",
                        textOverflow: "ellipsis",
                      }}
                    >
                      @{profile.login}
                    </div>

                    <div
                      style={{
                        color: theme.muted,
                        fontSize: 13,
                      }}
                    >
                      {primary?.title ??
                        "Your year in code"}
                    </div>
                  </div>
                </div>

                {/* Main contribution figure */}

                <div>

                  <div
                    style={{
                      fontSize: isStory ? 100 : 82,
                      fontWeight: 900,
                      letterSpacing: "-5px",
                      lineHeight: 1,
                      color: theme.accent,
                    }}
                  >
                    {analytics.totalContributions.toLocaleString(
                      "en-US"
                    )}
                  </div>

                  <div
                    style={{
                      fontSize: isStory ? 28 : 21,
                      fontWeight: 700,
                      letterSpacing: "-0.7px",
                      marginTop: 4,
                    }}
                  >
                    GitHub contributions
                  </div>

                </div>

                {/* Monthly contribution chart */}

                <div>

                  <div
                    style={{
                      display: "flex",
                      gap: 7,
                      alignItems: "flex-end",
                      height: isStory ? 168 : 72,
                    }}
                  >

                    {analytics.monthlyContributions.map(
                      (count, index) => (
                        <div
                          key={index}
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "flex-end",
                            flex: 1,
                            height: "100%",
                          }}
                        >

                          <div
                            style={{
                              height: `${
                                (count / maxMonth) * 100
                              }%`,
                              minHeight: 3,
                              backgroundColor:
                                count === 0
                                  ? "#ffffff20"
                                  : count === maxMonth
                                    ? theme.accent
                                    : `${theme.accent}80`,
                              borderRadius: "4px 4px 0 0",
                            }}
                          />

                        </div>
                      )
                    )}

                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: 7,
                      marginTop: 5,
                    }}
                  >
                    {months.map((month, index) => (
                      <div
                        key={index}
                        style={{
                          flex: 1,
                          textAlign: "center",
                          color: theme.muted,
                          fontSize: 10,
                        }}
                      >
                        {month}
                      </div>
                    ))}
                  </div>

                </div>

                {/* Main statistical breakdown */}

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: isStory
                      ? "repeat(2, minmax(0, 1fr))"
                      : "repeat(4, minmax(0, 1fr))",
                    gap: isStory ? 18 : 10,
                  }}
                >

                  {stats.map((stat) => (
                    <div
                      key={stat.label}
                      style={{
                        minWidth: 0,
                        padding: isStory ? 17 : 10,
                        backgroundColor: "#ffffff0b",
                        border: "1px solid #ffffff15",
                        borderRadius: 12,
                      }}
                    >

                      <div
                        style={{
                          fontSize: isStory ? 30 : 20,
                          fontWeight: 800,
                          letterSpacing: "-0.6px",
                        }}
                      >
                        {stat.value}
                      </div>

                      <div
                        style={{
                          color: theme.muted,
                          fontSize: isStory ? 11 : 9,
                          fontWeight: 600,
                          marginTop: 4,
                          letterSpacing: "0.4px",
                        }}
                      >
                        {stat.label}
                      </div>

                    </div>
                  ))}

                </div>

                {/* Language and personality */}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                    borderTop: "1px solid #ffffff20",
                    paddingTop: 14,
                  }}
                >

                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 10,
                        color: theme.muted,
                        letterSpacing: "1.5px",
                      }}
                    >
                      TOP LANGUAGE NOW
                    </div>

                    <div
                      style={{
                        fontSize: isStory ? 22 : 17,
                        fontWeight: 700,
                        color: theme.accent,
                        marginTop: 3,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        maxWidth: 220,
                      }}
                    >
                      {topLanguage?.name ?? "N/A"}
                    </div>
                  </div>

                  <div
                    style={{
                      textAlign: "right",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 10,
                        color: theme.muted,
                        letterSpacing: "1.5px",
                      }}
                    >
                      DEVELOPER DNA
                    </div>

                    <div
                      style={{
                        fontSize: isStory ? 20 : 15,
                        fontWeight: 700,
                        marginTop: 3,
                      }}
                    >
                      {primary?.title ?? "Exploring"}
                    </div>

                  </div>

                </div>

                {/* Additional story footer */}

                {isStory && (
                  <div
                    style={{
                      textAlign: "center",
                      color: theme.muted,
                      fontSize: 14,
                      letterSpacing: "3px",
                    }}
                  >
                    YOUR YEAR IN CODE.
                  </div>
                )}

              </div>

            </div>

          </div>

        </div>

        {/* Customization controls */}

        <div className="min-w-0 space-y-6 rounded-3xl border border-[#25322e] bg-[#101916] p-6">

          <div>
            <h3 className="text-xl font-bold text-white">
              Make it yours.
            </h3>

            <p className="mt-2 text-sm text-zinc-400">
              Choose a format and visual theme.
            </p>
          </div>

          {/* Format selection */}

          <div>

            <h4 className="mb-3 text-sm font-semibold text-white">
              Card format
            </h4>

            <div className="grid grid-cols-2 gap-3">

              <button
                type="button"
                disabled={busy}
                aria-pressed={format === "square"}
                onClick={() => {
                  setFormat("square");
                  setMessage("");
                }}
                className={`cursor-pointer rounded-xl border p-4 text-left transition ${
                  format === "square"
                    ? "border-emerald-400 bg-emerald-950/50"
                    : "border-zinc-700 hover:border-zinc-500"
                }`}
              >

                <div className="mb-3 h-8 w-8 rounded border-2 border-emerald-400" />

                <p className="font-semibold text-white">
                  Square
                </p>

                <p className="mt-1 text-xs text-zinc-400">
                  1080 × 1080
                </p>

              </button>

              <button
                type="button"
                disabled={busy}
                aria-pressed={format === "story"}
                onClick={() => {
                  setFormat("story");
                  setMessage("");
                }}
                className={`cursor-pointer rounded-xl border p-4 text-left transition ${
                  format === "story"
                    ? "border-emerald-400 bg-emerald-950/50"
                    : "border-zinc-700 hover:border-zinc-500"
                }`}
              >

                <div className="mb-3 h-8 w-5 rounded border-2 border-emerald-400" />

                <p className="font-semibold text-white">
                  Story
                </p>

                <p className="mt-1 text-xs text-zinc-400">
                  1080 × 1920
                </p>

              </button>

            </div>
          </div>

          {/* Theme selection */}

          <div>

            <h4 className="mb-3 text-sm font-semibold text-white">
              Color theme
            </h4>

            <div className="grid grid-cols-2 gap-3">

              {THEMES.map((item, index) => (
                <button
                  key={item.name}
                  type="button"
                  disabled={busy}
                  aria-pressed={themeIndex === index}
                  onClick={() => {
                    setThemeIndex(index);
                    setMessage("");
                  }}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-left transition"
                  style={{
                    borderColor:
                      themeIndex === index
                        ? item.accent
                        : "#33443b",

                    backgroundColor:
                      themeIndex === index
                        ? `${item.accent}12`
                        : "transparent",
                  }}
                >

                  <div
                    className="h-6 w-6 shrink-0 rounded-full"
                    style={{
                      background: `linear-gradient(
                        135deg,
                        ${item.accent},
                        ${item.secondary}
                      )`,
                    }}
                  />

                  <span className="text-sm font-medium text-white">
                    {item.name}
                  </span>

                </button>
              ))}

            </div>

          </div>

          {/* Export buttons */}

          <div className="space-y-3 border-t border-[#25322e] pt-6">

            <button
              type="button"
              disabled={busy}
              onClick={downloadCard}
              className="w-full cursor-pointer rounded-xl bg-emerald-400 px-5 py-4 font-bold text-black transition hover:bg-emerald-300 disabled:opacity-50"
            >
              {busy ? "Preparing..." : "↓ Download PNG"}
            </button>

            <div className="grid grid-cols-2 gap-3">

              <button
                type="button"
                disabled={busy}
                onClick={copyImage}
                className="cursor-pointer rounded-xl border border-[#33443b] px-4 py-3 text-sm font-medium text-white transition hover:bg-white/5 disabled:opacity-50"
              >
                Copy image
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={shareImage}
                className="cursor-pointer rounded-xl border border-[#33443b] px-4 py-3 text-sm font-medium text-white transition hover:bg-white/5 disabled:opacity-50"
              >
                Share ↗
              </button>

            </div>

            <button
              type="button"
              disabled={busy}
              onClick={copyMarkdown}
              className="w-full cursor-pointer rounded-xl border border-[#33443b] px-4 py-3 text-sm font-medium text-emerald-400 transition hover:bg-emerald-950/40"
            >
              Copy GitHub README Markdown
            </button>

          </div>

          {/* Export status */}

          {message && (
            <div
              role="status"
              className="rounded-xl border border-[#33443b] bg-black/20 p-4 text-sm text-zinc-300"
            >
              {message}
            </div>
          )}

          <p className="text-xs leading-5 text-zinc-500">
            Images are generated locally in your browser.
            README integration requires uploading the
            downloaded image to your repository.
          </p>

        </div>

      </div>

    </section>
  );
}