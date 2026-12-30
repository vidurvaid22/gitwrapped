import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import s from "./Wrapped.module.css";

type Props = { title: string; labels: string[]; values: number[]; peak: string | null };

export default function ActivityChart({ title, labels, values, peak }: Props) {
  const rows = labels.map((label, i) => ({ label, count: values[i] ?? 0 }));
  return (
    <section className={s.panel}>
      <div className={s.between}>
        <h2>{title}</h2>
        {peak && <span>Peak · {peak}</span>}
      </div>
      <div className={s.plot}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart data={rows} margin={{top:10, right:4, left:0, bottom:0}}>
            <CartesianGrid vertical={false} stroke="#293530" strokeDasharray="4 5" />
            <XAxis dataKey="label" axisLine={false} tickLine={false} minTickGap={4}
              tick={{fill:"#a1b3ab", fontSize:11}} />
            <YAxis allowDecimals={false} axisLine={false} tickLine={false} width={38}
              domain={[0, (max: number) => Math.max(1, max)]}
              tick={{fill:"#a1b3ab", fontSize:11}} />
            <Tooltip cursor={{fill:"#ffffff09"}} contentStyle={{background:"#101c17", borderColor:"#385146", borderRadius:12}} />
            <Bar dataKey="count" name="Contributions" fill="#51efa2" maxBarSize={38}
              radius={[5,5,0,0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className={s.values}>
        <summary>View counts</summary>
        {rows.map(row => <span key={row.label}>{row.label} {row.count}</span>)}
      </details>
    </section>
  );
}
