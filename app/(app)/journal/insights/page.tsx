"use client";
import { useEffect, useState } from "react";
import { format, parseISO, subDays } from "date-fns";
import { AiSection } from "@/components/journal/ai-section";
import { MoodChart, MoodKey } from "@/components/journal/mood-chart";
import { HUES } from "@/components/kinetic/hues";
import { Back, Hero, Loading, type LoadState } from "@/components/kinetic/layout";
import { KineticPage, useToday } from "@/components/kinetic/page";
import { Pills, Rolling, Tile, TileHead } from "@/components/kinetic/parts";
import { useJournal } from "@/lib/hooks/use-journal";
import "@/components/journal/insights.css";

type Range = "30" | "90" | "365";

export default function InsightsPage() {
  const today = useToday();
  const { entries, problems, habits, loadEntries, loadProblems, loadHabits } = useJournal();
  const [state, setState] = useState<LoadState>("loading");
  const [range, setRange] = useState<Range>("30");

  useEffect(() => {
    if (state !== "loading") return;
    Promise.all([loadEntries({ since: format(subDays(new Date(), 365), "yyyy-MM-dd") }), loadProblems(), loadHabits()])
      .then(() => setState("ready"), (e) => { console.error("[Insights] load error:", e); setState("failed"); });
  }, [state, loadEntries, loadProblems, loadHabits]);

  const days = Array.from({ length: 30 }, (_, i) => format(subDays(parseISO(today), 29 - i), "yyyy-MM-dd"));
  const byDate = new Map(entries.map((e) => [e.date, e]));
  const active = habits.filter((h) => h.active).map((h) => ({ ...h, done: days.filter((d) => byDate.get(d)?.habits?.[h.name]).length }));
  const written = days.filter((d) => byDate.has(d)).length;
  const kept = active.length ? active.reduce((s, h) => s + h.done, 0) / (active.length * 30) : 0;

  return (
    <KineticPage title="Journal" subtitle="Insights">
      <Back href="/journal">Journal</Back>
      <Hero sub="out of the last 30"><Rolling text={String(written)} /> <span>{written === 1 ? "day logged" : "days logged"}</span></Hero>
      <Loading state={state} what="your insights" onRetry={() => setState("loading")} />
      {state === "ready" && (
        <div className="vb-grid">
          <Tile wide hue={HUES.marigold} level={written / 30} label="Mood and energy">
            <TileHead title="Mood and energy"><Pills ink label="Time" value={range} onChange={setRange} options={[{ value: "30", label: "30 days" }, { value: "90", label: "90 days" }, { value: "365", label: "1 year" }]} /></TileHead>
            <div style={{ marginTop: 14 }}><MoodKey /></div>
            <MoodChart entries={entries} days={Number(range)} today={today} />
          </Tile>
          {active.length > 0 && (
            <Tile wide hue={HUES.green} level={kept} label="Habits, last 30 days">
              <TileHead title="Habits"><p>last 30 days</p></TileHead>
              <ul className="in-habits">
                {active.map((h) => (
                  <li key={h.id}>
                    <b>{h.name}</b>
                    <div className="in-days" role="img" aria-label={`${h.name}: ${h.done} of 30 days`}>
                      {days.map((d, i) => { const done = !!byDate.get(d)?.habits?.[h.name]; return <i key={d} data-done={done} title={`${format(parseISO(d), "d MMM")}: ${done ? "done" : "not done"}`} style={{ animationDelay: `${i * 12}ms` }} />; })}
                    </div>
                    <span>{h.done} {h.done === 1 ? "day" : "days"}</span>
                  </li>
                ))}
              </ul>
            </Tile>
          )}
          <AiSection entries={entries} problems={problems} />
        </div>
      )}
    </KineticPage>
  );
}
