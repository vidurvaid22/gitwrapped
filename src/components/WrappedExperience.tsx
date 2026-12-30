"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";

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

const SLIDE_DURATION = 7000;
const TOTAL_SLIDES = 9;

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr",
  "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec",
];

const SLIDE_COLORS = [
  "#34d399",
  "#a78bfa",
  "#4ade80",
  "#fb923c",
  "#38bdf8",
  "#f472b6",
  "#facc15",
  "#2dd4bf",
  "#34d399",
];

function AnimatedNumber({
  value,
  progress,
}: {
  value: number;
  progress: number;
}) {
  const reducedMotion = useReducedMotion();

  const fraction = reducedMotion
    ? 1
    : Math.min(progress * 3.5, 1);

  const eased = 1 - Math.pow(1 - fraction, 3);

  return (
    <span>
      {Math.round(value * eased).toLocaleString("en-US")}
    </span>
  );
}

export default function WrappedExperience({
  profile,
  repositories,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  

  const elapsedRef = useRef(0);

  const [open, setOpen] = useState(false);
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [shareMessage, setShareMessage] = useState("");

  const reducedMotion = useReducedMotion();

  const analytics = profile.analytics;
  const contributions = profile.contributionsCollection;

  const personality = calculatePersonality(
    profile,
    repositories
  );

  const primary = personality.primary;

  const topLanguage = repositories.languages[0];

  const days = contributions.contributionCalendar.weeks
    .flatMap((week) => week.contributionDays)
    .filter((day) =>
      day.date.startsWith(`${profile.year}-`)
    );

  const maxContributions = Math.max(
    1,
    ...days.map((day) => day.contributionCount)
  );

  const maxMonth = Math.max(
    1,
    ...analytics.monthlyContributions
  );

  const accent =
    slide === 7 && primary
      ? primary.color
      : SLIDE_COLORS[slide];

  const displayName = profile.name || profile.login;

  const total = analytics.totalContributions;

  const isLastSlide = slide === TOTAL_SLIDES - 1;

  // Open fullscreen experience
  function startExperience() {
    elapsedRef.current = 0;

    setSlide(0);
    setProgress(0);
    setPaused(Boolean(reducedMotion));
    setShareMessage("");
    setOpen(true);

    dialogRef.current?.showModal();
  }

  // Close fullscreen experience
  function closeExperience() {
    dialogRef.current?.close();
    setOpen(false);
  }

  // Navigate to a specific slide
  function goToSlide(index: number) {
    if (index < 0 || index >= TOTAL_SLIDES) return;

    elapsedRef.current = 0;

    setSlide(index);
    setProgress(0);
    setShareMessage("");
  }

  function nextSlide() {
    if (slide < TOTAL_SLIDES - 1) {
      goToSlide(slide + 1);
    }
  }

  function previousSlide() {
    if (slide > 0) {
      goToSlide(slide - 1);
    }
  }

  function replay() {
    setPaused(Boolean(reducedMotion));
    goToSlide(0);
  }

  
  // Trackpad, mouse drag and touchscreen navigation
  useEffect(() => {
    const dialog = dialogRef.current;

    if (!open || !dialog) return;

    let start: { x: number; y: number } | null = null;
    let accumulated = 0;
    let lastWheelTime = -Infinity;
    let locked = false;

    function move(direction: number) {
      elapsedRef.current = 0;
      setProgress(0);
      setShareMessage("");

      setSlide((current) =>
        Math.max(
          0,
          Math.min(current + direction, TOTAL_SLIDES - 1)
        )
      );
    }

    function handleWheel(event: WheelEvent) {
      if (
        event.ctrlKey ||
        Math.abs(event.deltaX) <= Math.abs(event.deltaY)
      ) return;

      event.preventDefault();

      if (event.timeStamp - lastWheelTime > 200) {
        accumulated = 0;
        locked = false;
      }

      lastWheelTime = event.timeStamp;

      if (locked) return;

      accumulated += event.deltaX;

      if (Math.abs(accumulated) >= 50) {
        locked = true;
        move(accumulated > 0 ? 1 : -1);
      }
    }

    function handlePointerDown(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0) return;

      if (
        event.target instanceof Element &&
        event.target.closest("button, a")
      ) return;

      start = {
        x: event.clientX,
        y: event.clientY,
      };

      dialog?.setPointerCapture(event.pointerId);
    }

    function handlePointerUp(event: PointerEvent) {
      if (!start || !event.isPrimary) return;

      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;

      start = null;

      if (
        Math.abs(dx) > 45 &&
        Math.abs(dx) > Math.abs(dy) * 1.5
      ) {
        move(dx < 0 ? 1 : -1);
      }
    }

    function handleCancel() {
      start = null;
    }

    dialog.addEventListener("wheel", handleWheel, {
      passive: false,
    });

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);
    dialog.addEventListener("pointercancel", handleCancel);

    return () => {
      dialog.removeEventListener("wheel", handleWheel);
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
      dialog.removeEventListener("pointercancel", handleCancel);
    };
  }, [open]);

  // Automatic slide progression
  useEffect(() => {
    if (!open || paused || isLastSlide) return;

    let frameId: number;
    let previousTime = performance.now();

    function tick(currentTime: number) {
      const delta = currentTime - previousTime;

      previousTime = currentTime;

      if (!document.hidden) {
        elapsedRef.current += Math.min(delta, 100);
      }

      const fraction = Math.min(
        elapsedRef.current / SLIDE_DURATION,
        1
      );

      setProgress(fraction);

      if (fraction >= 1) {
        elapsedRef.current = 0;

        setProgress(0);
        setSlide((current) =>
          Math.min(current + 1, TOTAL_SLIDES - 1)
        );

        return;
      }

      frameId = requestAnimationFrame(tick);
    }

    frameId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frameId);
  }, [open, paused, slide, isLastSlide]);

  // Prevent background scrolling
  useEffect(() => {
    if (!open) return;

    const originalOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [open]);

  // Share text summary
  async function shareWrapped() {
    const text = [
      `My ${profile.year} GitWrapped`,
      "",
      `@${profile.login}`,
      `${total.toLocaleString()} contributions`,
      `${analytics.activeDays} active days`,
      `${analytics.longestStreak}-day longest streak`,
      `Top language: ${topLanguage?.name ?? "N/A"}`,
      `Developer personality: ${primary?.title ?? "N/A"}`,
      "",
      `https://github.com/${profile.login}`,
    ].join("\n");

    try {
      if (navigator.share) {
        await navigator.share({
          title: "My GitWrapped",
          text,
        });

        setShareMessage("Shared successfully!");
      } else {
        await navigator.clipboard.writeText(text);

        setShareMessage("Summary copied to clipboard!");
      }
    } catch (error) {
      if (
        error instanceof Error &&
        error.name === "AbortError"
      ) {
        return;
      }

      setShareMessage("Unable to share automatically.");
    }
  }

  // Heatmap colors
  function getHeatmapColor(count: number) {
    if (count === 0) return "#ffffff12";

    const ratio = count / maxContributions;

    if (ratio < 0.25) return "#166534";
    if (ratio < 0.5) return "#16a34a";
    if (ratio < 0.75) return "#4ade80";

    return "#bbf7d0";
  }

  function renderSlide() {
    switch (slide) {

      // SLIDE 1: Introduction
      case 0:
        return (
          <div className="text-center">

            <motion.div
              initial={
                reducedMotion ? false : { scale: 0.6 }
              }
              animate={{ scale: 1 }}
              transition={{
                type: "spring",
                stiffness: 120,
              }}
              className="mb-8 font-mono text-sm uppercase tracking-[0.3em] text-emerald-300"
            >
              GitWrapped / {profile.year}
            </motion.div>

            <h1 className="break-words text-4xl font-black tracking-tight sm:text-6xl md:text-8xl">
              Hey,
              <br />

              <span style={{ color: accent }}>
                {displayName}.
              </span>
            </h1>

            <p className="mt-8 text-xl text-zinc-300 sm:text-2xl">
              Your year in code is ready.
            </p>

            <p className="mt-3 text-sm text-zinc-400">
              Let&apos;s see what you built.
            </p>

          </div>
        );

      // SLIDE 2: Contributions
      case 1:
        return (
          <div className="text-center">

            <p className="mb-5 text-xl text-zinc-300">
              This year, you made
            </p>

            <h1
              className="text-[clamp(3.5rem,15vw,10rem)] font-black leading-none tracking-tighter"
              style={{ color: accent }}
            >
              <AnimatedNumber
                value={total}
                progress={progress}
              />
            </h1>

            <h2 className="mt-5 text-3xl font-bold sm:text-5xl">
              Contributions.
            </h2>

            <p className="mt-7 text-lg text-zinc-300">
              Across {analytics.activeDays} active days.
            </p>

            <div className="mx-auto mt-10 grid max-w-xl grid-cols-3 gap-3">

              {[
                {
                  label: "Commits",
                  value:
                    contributions.totalCommitContributions,
                },
                {
                  label: "Pull requests",
                  value:
                    contributions.totalPullRequestContributions,
                },
                {
                  label: "Issues",
                  value:
                    contributions.totalIssueContributions,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-white/10 bg-white/5 p-4"
                >
                  <p className="text-2xl font-bold">
                    {item.value.toLocaleString()}
                  </p>

                  <p className="mt-1 text-xs text-zinc-400">
                    {item.label}
                  </p>
                </div>
              ))}

            </div>
          </div>
        );

      // SLIDE 3: Contribution calendar
      case 2:
        return (
          <div className="w-full text-center">

            <h2 className="text-4xl font-black tracking-tight sm:text-6xl">
              Every day
              <br />
              <span style={{ color: accent }}>
                tells a story.
              </span>
            </h2>

            <div
              className="mx-auto my-10 grid w-full max-w-3xl gap-[2px] sm:gap-1"
              style={{
                gridTemplateColumns:
                  "repeat(54, minmax(0, 1fr))",
                gridTemplateRows:
                  "repeat(7, minmax(0, 1fr))",
              }}
              aria-label="Contribution calendar"
            >
              {days.map((day, index) => {
                const firstDay = new Date(
                  Date.UTC(profile.year, 0, 1)
                ).getUTCDay();

                const column =
                  Math.floor(
                    (index + firstDay) / 7
                  ) + 1;

                const visible =
                  reducedMotion ||
                  progress * 2 >= index / Math.max(days.length, 1);

                return (
                  <div
                    key={day.date}
                    title={`${day.date}: ${day.contributionCount} contributions`}
                    className="aspect-square rounded-[2px] transition-opacity duration-200"
                    style={{
                      gridColumn: column,
                      gridRow: day.weekday + 1,
                      backgroundColor: getHeatmapColor(
                        day.contributionCount
                      ),
                      opacity: visible ? 1 : 0.08,
                    }}
                  />
                );
              })}
            </div>

            <p className="text-xl text-zinc-300">
              You contributed on{" "}
              <span
                className="font-bold"
                style={{ color: accent }}
              >
                {analytics.activeDays} days
              </span>
              .
            </p>

            <p className="mt-3 text-sm text-zinc-400">
              {analytics.averagePerActiveDay} contributions
              per active day
            </p>

          </div>
        );

      // SLIDE 4: Longest streak
      case 3:
        return (
          <div className="text-center">

            <motion.div
              initial={
                reducedMotion
                  ? false
                  : { scale: 0, rotate: -25 }
              }
              animate={{
                scale: 1,
                rotate: 0,
              }}
              transition={{ type: "spring" }}
              className="mb-6 text-7xl"
            >
              🔥
            </motion.div>

            <p className="text-xl text-zinc-300">
              Your longest streak was
            </p>

            <h1
              className="my-5 text-[clamp(5rem,18vw,12rem)] font-black leading-none"
              style={{ color: accent }}
            >
              <AnimatedNumber
                value={analytics.longestStreak}
                progress={progress}
              />
            </h1>

            <h2 className="text-4xl font-bold">
              {analytics.longestStreak === 1
                ? "Day."
                : "Days."}
            </h2>

            <p className="mt-5 text-zinc-400">
              Consecutive days with GitHub contributions.
            </p>

          </div>
        );

      // SLIDE 5: Busiest month
      case 4:
        return (
          <div className="w-full text-center">

            <p className="mb-4 text-xl text-zinc-300">
              Your most active month was
            </p>

            <h1
              className="text-5xl font-black tracking-tight sm:text-7xl"
              style={{ color: accent }}
            >
              {analytics.busiestMonth ?? "No activity"}
            </h1>

            <div className="mx-auto mt-12 flex h-48 max-w-2xl items-end justify-between gap-1 sm:gap-3">

              {analytics.monthlyContributions.map(
                (count, index) => (
                  <div
                    key={MONTHS[index]}
                    className="flex h-full min-w-0 flex-1 flex-col justify-end"
                  >

                    <div
                      className="relative flex flex-1 items-end"
                      title={`${MONTHS[index]}: ${count}`}
                    >
                      <motion.div
                        initial={
                          reducedMotion
                            ? false
                            : { height: 0 }
                        }
                        animate={{
                          height: `${
                            (count / maxMonth) * 100
                          }%`,
                        }}
                        transition={{
                          duration: reducedMotion ? 0 : 0.65,
                          delay: reducedMotion
                            ? 0
                            : index * 0.06,
                        }}
                        className="w-full rounded-t-md"
                        style={{
                          backgroundColor:
                            count === maxMonth
                              ? accent
                              : `${accent}60`,
                        }}
                      />
                    </div>

                    <span className="mt-3 text-[9px] text-zinc-400 sm:text-xs">
                      {MONTHS[index]}
                    </span>

                  </div>
                )
              )}

            </div>

            <p className="mt-8 text-lg text-zinc-300">
              {Math.max(
                0,
                ...analytics.monthlyContributions
              ).toLocaleString()}{" "}
              contributions in your busiest month.
            </p>

          </div>
        );

      // SLIDE 6: Programming languages
      case 5:
        return (
          <div className="w-full max-w-xl text-center">

            <p className="text-xl text-zinc-300">
              Your codebase speaks
            </p>

            <h1
              className="mt-4 break-words text-5xl font-black tracking-tight sm:text-7xl"
              style={{ color: accent }}
            >
              {topLanguage?.name ?? "No language data"}
            </h1>

            {topLanguage && (
              <p className="mt-4 text-lg text-zinc-300">
                {topLanguage.percent}% of analyzed code
              </p>
            )}

            <div className="mt-10 space-y-5">

              {repositories.languages
                .slice(0, 5)
                .map((language, index) => (
                  <div key={language.name}>

                    <div className="mb-2 flex justify-between gap-3 text-sm">

                      <span>{language.name}</span>

                      <span className="text-zinc-300">
                        {language.percent}%
                      </span>

                    </div>

                    <div className="h-3 overflow-hidden rounded-full bg-white/10">

                      <motion.div
                        initial={
                          reducedMotion
                            ? false
                            : { width: 0 }
                        }
                        animate={{
                          width: `${language.percent}%`,
                        }}
                        transition={{
                          duration: reducedMotion ? 0 : 0.8,
                          delay: reducedMotion
                            ? 0
                            : index * 0.15,
                        }}
                        className="h-full rounded-full"
                        style={{
                          backgroundColor: language.color,
                        }}
                      />

                    </div>

                  </div>
                ))}

            </div>

            <p className="mt-8 text-xs text-zinc-400">
              Based on current public, non-forked repositories.
            </p>

          </div>
        );

      // SLIDE 7: Repository achievements
      case 6:
        return (
          <div className="w-full max-w-2xl text-center">

            <h2 className="text-4xl font-black tracking-tight sm:text-6xl">
              Look what
              <br />
              <span style={{ color: accent }}>
                you built.
              </span>
            </h2>

            <div className="mt-10 grid grid-cols-2 gap-4">

              {[
                {
                  label: "Original repositories",
                  value: repositories.originals,
                  icon: "📦",
                },
                {
                  label: "Stars received",
                  value: repositories.stars,
                  icon: "⭐",
                },
                {
                  label: "Forks received",
                  value: repositories.forksReceived,
                  icon: "🔀",
                },
                {
                  label: "Language categories",
                  value: repositories.languages.length,
                  icon: "💻",
                },
              ].map((item, index) => (
                <motion.div
                  key={item.label}
                  initial={
                    reducedMotion
                      ? false
                      : { opacity: 0, y: 25 }
                  }
                  animate={{
                    opacity: 1,
                    y: 0,
                  }}
                  transition={{
                    delay: reducedMotion
                      ? 0
                      : index * 0.15,
                  }}
                  className="rounded-3xl border border-white/10 bg-white/5 p-5"
                >

                  <div className="mb-3 text-3xl">
                    {item.icon}
                  </div>

                  <div
                    className="text-3xl font-black sm:text-5xl"
                    style={{ color: accent }}
                  >
                    <AnimatedNumber
                      value={item.value}
                      progress={progress}
                    />
                  </div>

                  <p className="mt-2 text-sm text-zinc-300">
                    {item.label}
                  </p>

                </motion.div>
              ))}

            </div>

            <p className="mt-6 text-xs text-zinc-400">
              Current snapshot of {repositories.analyzed} public
              repositories
              {repositories.partial
                ? " · Partial coverage"
                : ""}
            </p>

          </div>
        );

      // SLIDE 8: Developer personality
      case 7:
        return (
          <div className="max-w-2xl text-center">

            <p className="mb-8 font-mono text-sm uppercase tracking-[0.25em] text-zinc-400">
              Your developer DNA
            </p>

            <motion.div
              initial={
                reducedMotion
                  ? false
                  : { scale: 0, rotate: -30 }
              }
              animate={{
                scale: 1,
                rotate: 0,
              }}
              transition={{
                type: "spring",
                stiffness: 120,
              }}
              className="mb-6 text-8xl"
            >
              {primary?.emoji ?? "💻"}
            </motion.div>

            <h1
              className="text-4xl font-black tracking-tight sm:text-7xl"
              style={{ color: accent }}
            >
              {primary?.title ?? "Still exploring"}
            </h1>

            {primary && (
              <div
                className="mt-5 text-3xl font-bold"
                style={{ color: accent }}
              >
                <AnimatedNumber
                  value={primary.score}
                  progress={progress}
                />
                /100
              </div>
            )}

            <p className="mt-6 text-lg leading-8 text-zinc-300">
              {primary?.description ?? personality.summary}
            </p>

            {personality.secondary && (
              <div className="mt-7 inline-block rounded-full border border-white/10 bg-white/5 px-5 py-3 text-sm">

                {personality.secondary.emoji} Also matches{" "}
                {personality.secondary.title}

              </div>
            )}

            {personality.limitedData && (
              <p className="mt-5 text-xs text-amber-300">
                Based on limited activity or repository data.
              </p>
            )}

          </div>
        );

      // SLIDE 9: Final recap
      case 8:
        return (
          <div className="w-full max-w-xl text-center">

            <p className="mb-4 font-mono text-sm uppercase tracking-[0.2em] text-emerald-300">
              GitWrapped {profile.year}
            </p>

            <h1 className="break-words text-4xl font-black tracking-tight sm:text-5xl">
              @{profile.login}
            </h1>

            <p
              className="mt-4 text-xl font-semibold"
              style={{ color: accent }}
            >
              {primary?.emoji} {primary?.title}
            </p>

            <div className="mt-8 grid grid-cols-2 gap-3">

              {[
                {
                  label: "Contributions",
                  value: total.toLocaleString(),
                },
                {
                  label: "Active days",
                  value: analytics.activeDays,
                },
                {
                  label: "Longest streak",
                  value: `${analytics.longestStreak} ${
                    analytics.longestStreak === 1
                      ? "day"
                      : "days"
                  }`,
                },
                {
                  label: "Top language now",
                  value: topLanguage?.name ?? "N/A",
                },
                {
                  label: "Original repos now",
                  value: repositories.originals,
                },
                {
                  label: "Stars now",
                  value: repositories.stars,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-white/10 bg-white/5 p-4"
                >
                  <p className="break-words text-2xl font-bold text-white">
                    {item.value}
                  </p>

                  <p className="mt-1 text-xs text-zinc-400">
                    {item.label}
                  </p>

                </div>
              ))}

            </div>

            <div className="mt-8 flex flex-wrap justify-center gap-3">

              <button
                type="button"
                onClick={shareWrapped}
                className="cursor-pointer rounded-full bg-emerald-400 px-6 py-3 font-semibold text-black transition hover:bg-emerald-300"
              >
                Share Wrapped ↗
              </button>

              <button
                type="button"
                onClick={replay}
                className="cursor-pointer rounded-full border border-white/20 px-6 py-3 font-semibold transition hover:bg-white/10"
              >
                Replay ↻
              </button>

            </div>

            {shareMessage && (
              <p
                role="status"
                className="mt-4 text-sm text-emerald-300"
              >
                {shareMessage}
              </p>
            )}

          </div>
        );

      default:
        return null;
    }
  }

  return (
    <>
      {/* Launch experience button */}

      <div className="mb-6 flex justify-center">

        <motion.button
          type="button"
          onClick={startExperience}
          whileHover={
            reducedMotion ? undefined : { scale: 1.04 }
          }
          whileTap={
            reducedMotion ? undefined : { scale: 0.97 }
          }
          className="cursor-pointer rounded-full bg-emerald-400 px-8 py-4 text-base font-bold text-black shadow-lg shadow-emerald-500/15 transition-colors hover:bg-emerald-300"
        >
          ▶ Play My Wrapped
        </motion.button>

      </div>

      {/* Fullscreen experience */}

      <dialog
        ref={dialogRef}
        aria-label="GitWrapped annual experience"
        onClose={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") {
            event.preventDefault();
            nextSlide();
          }

          if (event.key === "ArrowLeft") {
            event.preventDefault();
            previousSlide();
          }

          if (
            event.code === "Space" &&
            !isLastSlide &&
            !(event.target instanceof HTMLButtonElement)
          ) {
            event.preventDefault();
            setPaused((current) => !current);
          }
        }}
        style={{
          touchAction: "pan-y",
          overscrollBehaviorX: "none",
        }}
        className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden border-0 bg-black p-0 text-white backdrop:bg-black"
      >

        {open && (
          <div
            className="relative flex h-full w-full flex-col overflow-hidden transition-colors duration-700"
            style={{
              background: `
                radial-gradient(
                  circle at 15% 15%,
                  ${accent}25,
                  transparent 50%
                ),
                radial-gradient(
                  circle at 85% 85%,
                  ${accent}18,
                  transparent 45%
                ),
                #060b09
              `,
            }}
          >

            {/* Progress bars */}

            <div className="relative z-20 flex gap-1.5 px-4 pt-5 sm:px-8">

              {Array.from(
                { length: TOTAL_SLIDES },
                (_, index) => (
                  <button
                    type="button"
                    key={index}
                    aria-label={`Go to slide ${index + 1}`}
                    onClick={() => goToSlide(index)}
                    className="flex h-5 flex-1 cursor-pointer items-center"
                  >
                    <span className="block h-1 w-full overflow-hidden rounded-full bg-white/20">

                      <span
                        className="block h-full rounded-full bg-white"
                        style={{
                          width:
                            index < slide ||
                            (index === slide && isLastSlide)
                              ? "100%"
                              : index === slide
                                ? `${progress * 100}%`
                                : "0%",
                        }}
                      />

                    </span>
                  </button>
                )
              )}

            </div>

            {/* Top controls */}

            <div className="relative z-20 flex items-center justify-between px-5 py-3 sm:px-10">

              <div>
                <p className="text-xl font-bold tracking-tight">
                  Git
                  <span style={{ color: accent }}>
                    Wrapped
                  </span>
                </p>

                <p className="text-xs text-zinc-400">
                  {profile.year} · @{profile.login}
                </p>
              </div>

              <div className="flex items-center gap-3">

                {!isLastSlide && (
                  <button
                    type="button"
                    aria-label={
                      paused ? "Resume" : "Pause"
                    }
                    onClick={() =>
                      setPaused((current) => !current)
                    }
                    className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 transition hover:bg-white/15"
                  >
                    {paused ? "▶" : "❚❚"}
                  </button>
                )}

                <button
                  type="button"
                  onClick={closeExperience}
                  aria-label="Close Wrapped"
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-xl transition hover:bg-white/15"
                >
                  ✕
                </button>

              </div>
            </div>

            {/* Animated slide content */}

            <div
              className="relative flex min-h-0 flex-1 overflow-y-auto px-6 py-6"
              tabIndex={0}
            >

              <AnimatePresence mode="wait">

                <motion.div
                  key={slide}
                  initial={
                    reducedMotion
                      ? false
                      : {
                          opacity: 0,
                          y: 30,
                          scale: 0.96,
                        }
                  }
                  animate={{
                    opacity: 1,
                    y: 0,
                    scale: 1,
                  }}
                  exit={
                    reducedMotion
                      ? { opacity: 0 }
                      : {
                          opacity: 0,
                          y: -25,
                          scale: 0.98,
                        }
                  }
                  transition={{
                    duration: reducedMotion ? 0 : 0.35,
                    ease: "easeOut",
                  }}
                  className="m-auto flex w-full max-w-4xl items-center justify-center"
                >
                  {renderSlide()}
                </motion.div>

              </AnimatePresence>

            </div>

            {/* Bottom navigation */}

            <div className="relative z-20 flex items-center justify-between gap-4 px-5 py-5 sm:px-10 sm:pb-8">

              <button
                type="button"
                onClick={previousSlide}
                disabled={slide === 0}
                className="cursor-pointer rounded-full border border-white/15 bg-white/5 px-5 py-3 text-sm transition hover:bg-white/10 disabled:cursor-default disabled:opacity-20"
              >
                ← Back
              </button>

              <span
                aria-live="polite"
                className="font-mono text-sm text-zinc-400"
              >
                {String(slide + 1).padStart(2, "0")}
                {" / "}
                {String(TOTAL_SLIDES).padStart(2, "0")}
              </span>

              <button
                type="button"
                onClick={
                  isLastSlide
                    ? closeExperience
                    : nextSlide
                }
                className="cursor-pointer rounded-full px-5 py-3 text-sm font-bold text-black transition hover:brightness-110"
                style={{
                  backgroundColor: accent,
                }}
              >
                {isLastSlide ? "Done ✓" : "Next →"}
              </button>

            </div>
          </div>
        )}

      </dialog>
    </>
  );
}