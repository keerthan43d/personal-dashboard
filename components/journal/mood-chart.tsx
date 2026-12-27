"use client";
import { format, parseISO, subDays } from "date-fns";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ENERGY_LABELS, MOOD_LABELS } from "@/lib/journal-constants";
import type { JournalEntry } from "@/lib/db/schemas";

const MOOD = "#5B3DF5";
const ENERGY = "#C2410C";
const tick = { fill: "#16121f", fontSize: 13, fontWeight: 600 };

/** Mood and energy, one point per day. Every day has its place, so gaps look like gaps. */
export function MoodChart({ entries, days, today }: { entries: JournalEntry[]; days: number; today: string }) {
  const byDate = new Map(entries.map((e) => [e.date, e]));
  const end = parseISO(today);
  const data = Array.from({ length: days }, (_, i) => {
    const date = format(subDays(end, days - 1 - i), "yyyy-MM-dd");
    const e = byDate.get(date);
    return { date, mood: e?.mood || null, energy: e?.energy || null };
  });
  if (!data.some((d) => d.mood || d.energy)) return <p style={{ marginTop: 18, fontWeight: 600 }}>No mood or energy logged in this time. Pick a face in the Journal to start.</p>;
  const dot = days <= 90;
  return (
    <div className="in-plot">
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={data} margin={{ top: 8, right: 12, left: -26, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="rgba(22,18,31,.12)" />
          <XAxis dataKey="date" tick={tick} axisLine={false} tickLine={false} minTickGap={40} tickFormatter={(d: string) => format(parseISO(d), days > 90 ? "MMM" : "d MMM")} />
          <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={tick} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ stroke: "#16121f", strokeWidth: 1 }} content={({ active, payload }) => {
            const p = payload?.[0]?.payload as (typeof data)[number] | undefined;
            if (!active || !p) return null;
            return (
              <div className="in-tip">
                {format(parseISO(p.date), "EEE d MMM")}<br />
                {p.mood ? `Mood: ${MOOD_LABELS[p.mood]}` : "No mood"}<br />{p.energy ? `Energy: ${ENERGY_LABELS[p.energy]}` : "No energy"}
              </div>
            );
          }} />
          <Line type="linear" dataKey="energy" stroke={ENERGY} strokeWidth={2} strokeDasharray="6 4" dot={dot ? { r: 3, fill: ENERGY, strokeWidth: 0 } : false} connectNulls />
          <Line type="linear" dataKey="mood" stroke={MOOD} strokeWidth={3} dot={dot ? { r: 4.5, fill: MOOD, stroke: "#fff", strokeWidth: 1.5 } : false} connectNulls />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MoodKey() {
  return (
    <div className="in-key">
      <span><svg aria-hidden><line x1="0" x2="30" y1="4" y2="4" stroke={MOOD} strokeWidth="4" /></svg>Mood</span>
      <span><svg aria-hidden><line x1="0" x2="30" y1="4" y2="4" stroke={ENERGY} strokeWidth="3" strokeDasharray="6 4" /></svg>Energy</span>
    </div>
  );
}
