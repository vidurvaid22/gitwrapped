import Image from "next/image";
import type { calculateAnalytics, ContributionWeek } from "../lib/analytics";
import Heatmap from "./Heatmap";
import ActivityChart from "./ActivityChart";
import s from "./Wrapped.module.css";

type Count = { totalCount: number };

export interface Wrapped {
  login: string;
  name: string | null;
  avatarUrl: string;
  bio: string | null;
  year: number;
  followers: Count;
  following: Count;
  repositories: Count;
  analytics: ReturnType<typeof calculateAnalytics>;
  contributionsCollection: {
    totalCommitContributions: number;
    totalIssueContributions: number;
    totalPullRequestContributions: number;
    totalPullRequestReviewContributions: number;
    contributionCalendar: { weeks: ContributionWeek[]; totalContributions: number };
  };
}

const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const weekdays = "Sun Mon Tue Wed Thu Fri Sat".split(" ");
const number = (n: number) => n.toLocaleString("en-US");

export default function Dashboard({ data }: { data: Wrapped }) {
  const { analytics: a, contributionsCollection: c, year } = data;
  const day = a.busiestDay;
  const hasActivity = a.totalContributions > 0;
  const peak = day ? new Date(day.date + "T00:00:00Z").toLocaleDateString("en-US",
    {month: "short", day: "numeric", timeZone: "UTC"}) : "—";
  const categories = [
    ["Commits", number(c.totalCommitContributions)],
    ["Issues opened", number(c.totalIssueContributions)],
    ["Pull requests", number(c.totalPullRequestContributions)],
    ["PR reviews", number(c.totalPullRequestReviewContributions)],
  ];
  const stats = [
    ["Active days", number(a.activeDays), "At least one contribution"],
    ["Longest streak", a.longestStreak + (a.longestStreak === 1 ? " day" : " days"), "Within the selected year"],
    ["Busiest day", peak, day ? number(day.contributions) + (day.contributions === 1 ? " contribution" : " contributions") : "No activity"],
    ["Daily average", hasActivity ? number(a.averagePerActiveDay) : "—", "Per active day"],
  ];
  return (
    <article className={s.report}>
      <section className={s.hero}>
        <div className={s.person}>
          <Image src={data.avatarUrl} width={64} height={64} alt="" unoptimized />
          <div>
            <h1>{data.name || data.login}</h1>
            <a href={`https://github.com/${data.login}`} target="_blank" rel="noreferrer">@{data.login} ↗</a>
          </div>
        </div>
        <div className={s.total}>
          <span className={s.kicker}>{year} / Contributions</span>
          <strong>{number(a.totalContributions)}</strong>
        </div>
        <div className={s.details}>
          {data.bio && <p>{data.bio}</p>}
          <p>{number(data.repositories.totalCount)} public repos · {number(data.followers.totalCount)} followers · {number(data.following.totalCount)} following</p>
        </div>
      </section>
      {!hasActivity && <p>No contributions visible for {year}. Try another year above.</p>}
      <div className={s.stats}>
        {stats.map(([title, value, hint]) => (
          <section key={title} className={s.panel}>
            <h2>{title}</h2><strong>{value}</strong><small>{hint}</small>
          </section>
        ))}
      </div>
      <Heatmap weeks={c.contributionCalendar.weeks} year={year} />
      <div className={s.charts}>
        <ActivityChart title="By month" labels={months} values={a.monthlyContributions} peak={a.busiestMonth} />
        <ActivityChart title="By weekday" labels={weekdays} values={a.weekdayContributions} peak={a.busiestWeekday} />
      </div>
      <div className={s.charts}>
        <section className={s.panel}>
          <h2>Contribution types</h2>
          <dl className={s.types}>{categories.map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}</dl>
          <small>GitHub’s calendar can include additional contribution types.</small>
        </section>
        <section className={s.panel}>
          <h2>When you contribute</h2>
          {hasActivity ? <>
            <div className={s.split}><b>Weekdays</b><b>Weekends</b></div>
            <div className={s.track}><i style={{width: (100-a.weekendPercentage)+"%"}} /></div>
            <div className={s.split}>
              <strong>{number(100-a.weekendPercentage)}%</strong>
              <strong>{number(a.weekendPercentage)}%</strong>
            </div>
          </> : <p>No activity to compare.</p>}
        </section>
      </div>
      <small>GitHub activity for {year} · Profile counts reflect the current account.</small>
    </article>
  );
}
