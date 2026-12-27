"use client";
import { differenceInCalendarDays, parseISO } from "date-fns";
import { Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Camp } from "@/lib/db/fight-camp-repository";
import { Tile, TileHead } from "@/components/kinetic/parts";
import { HUES, INK } from "@/components/kinetic/hues";

const r1 = (n: number) => Math.round(n * 10) / 10;
const tick = { fill: INK, fontSize: 13, fontWeight: 600 };

/** Weight as an average of the last 7 weigh-ins, against a straight line to the target. */
export function WeightTile({ camp, weights, unit, trend, progress, onPace }: {
  camp: Camp; weights: { date: string; weight: number }[]; unit: string; trend: number | null; progress: number | null; onPace: boolean | null;
}) {
  const start = parseISO(camp.startDate);
  const from = camp.weightStart ?? weights[0]?.weight ?? null;
  const to = camp.weightTarget;
  const points = weights
    .map((w) => ({ day: differenceInCalendarDays(parseISO(w.date), start) + 1, weight: Number(w.weight) }))
    .filter((p) => p.day >= 1 && p.day <= camp.lengthDays)
    .sort((a, b) => a.day - b.day);
  const data = points.map((p, i) => {
    const recent = points.slice(Math.max(0, i - 6), i + 1);
    return {
      day: p.day,
      trend: r1(recent.reduce((s, x) => s + x.weight, 0) / recent.length),
      planned: from != null && to != null ? r1(from + (to - from) * (p.day / camp.lengthDays)) : null,
    };
  });
  const values = [...data.map((x) => x.trend), ...(to != null ? [to] : []), ...(from != null ? [from] : [])];
  return (
    <Tile hue={HUES.violet} level={(progress ?? 0) / 100} label="Weight">
      <TileHead title="Weight">{progress != null && <p>{onPace ? "On pace" : "Behind pace"}</p>}</TileHead>
      {trend != null && <p className="vb-big">{trend} {unit}{to != null && <em>target {to} {unit}</em>}</p>}
      {data.length < 2 ? <p className="fc-gap">Weigh in on two days or more and your trend line appears here.</p> : (
        <div className="fc-chart">
          <ResponsiveContainer width="100%" height={210}>
            <LineChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <XAxis dataKey="day" type="number" domain={[1, camp.lengthDays]} ticks={[1, Math.round(camp.lengthDays / 2), camp.lengthDays]} tick={tick} tickFormatter={(d) => `Day ${d}`} axisLine={false} tickLine={false} />
              <YAxis domain={[Math.floor(Math.min(...values) - 0.5), Math.ceil(Math.max(...values) + 0.5)]} allowDecimals={false} tick={tick} axisLine={false} tickLine={false} width={34} />
              {to != null && <ReferenceLine y={to} stroke={INK} strokeWidth={2} strokeDasharray="2 6" />}
              <Tooltip contentStyle={{ background: "#fff", border: 0, borderRadius: 14, color: INK, fontWeight: 600 }} itemStyle={{ color: INK }} labelFormatter={(d) => `Day ${d}`} formatter={(v, n) => [`${v} ${unit}`, n === "trend" ? "Your trend" : "Plan"]} />
              <Line type="linear" dataKey="planned" stroke={INK} strokeOpacity={0.5} strokeWidth={2} strokeDasharray="6 5" dot={false} activeDot={false} />
              <Line type="monotone" dataKey="trend" stroke={INK} strokeWidth={4} dot={{ r: 4, fill: INK, strokeWidth: 0 }} activeDot={{ r: 7 }} />
            </LineChart>
          </ResponsiveContainer>
          <p>Solid is you{data[0].planned != null && ", dashed is the plan"}{to != null && ", dotted is the target"}.</p>
        </div>
      )}
    </Tile>
  );
}
