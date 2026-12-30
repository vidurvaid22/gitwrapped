import { useState } from "react";
import type { ContributionWeek } from "../lib/analytics";
import s from "./Wrapped.module.css";

const palette = ["#24322d", "#135338", "#198452", "#36c57d", "#83ffc0"];
const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

export default function Heatmap({ weeks, year }: { weeks: ContributionWeek[]; year: number }) {
  const [selection, setSelection] = useState("");
  const days = weeks.flatMap(w => w.contributionDays).filter(d => d.date.startsWith(year + "-"));
  const maxCount = Math.max(1, ...days.map(d => d.contributionCount));
  // Offset from Sunday, so a partial first week and leap years line up.
  const start = Date.UTC(year, 0, 1);
  const offset = new Date(start).getUTCDay();
  const column = (time: number) => Math.floor(((time-start)/86400000 + offset)/7) + 1;
  const columns = column(Date.UTC(year,11,31));
  return (
    <section className={s.panel}>
      <div className={s.between}>
        <h2>Contribution calendar</h2>
        <div className={s.legend}>Less {palette.map(color => <i key={color} style={{background:color}} />)} More</div>
      </div>
      <div className={s.scroll}>
        <div className={s.grid} style={{gridTemplateColumns:`repeat(${columns}, minmax(0,1fr))`}}>
          {months.map((month, i) => (
            <span key={month} style={{gridColumn:column(Date.UTC(year,i,1)), gridRow:1}}>{month}</span>
          ))}
          {days.map(d => {
            const count = d.contributionCount;
            const label = `${d.date} · ${count} contribution${count === 1 ? "" : "s"}`;
            return <button key={d.date} type="button" aria-label={label} title={label}
              onMouseEnter={() => setSelection(label)} onFocus={() => setSelection(label)}
              onClick={() => setSelection(label)}
              style={{ gridColumn:column(Date.parse(d.date)), gridRow:d.weekday+2,
                background:palette[Math.ceil(count/maxCount*4)] }} />;
          })}
        </div>
      </div>
      <small aria-live="polite">{selection || "Hover or tap a day to see its count. Scroll sideways on small screens."}</small>
    </section>
  );
}
