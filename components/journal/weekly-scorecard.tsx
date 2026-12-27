"use client";
import { useEffect, useRef, useState } from "react";
import { format, parseISO } from "date-fns";
import { useProductivity } from "@/lib/hooks/use-productivity";
import { burstFrom } from "@/components/kinetic/fx";
import { HUES, INK } from "@/components/kinetic/hues";
import { Rolling, Tile, TileHead } from "@/components/kinetic/parts";
import type { WeeklyScorecard as Card, WeeklyScorecardInput } from "@/lib/db/schemas";

const DIMENSIONS = [
  { key: "deepWorkScore", label: "Deep work", ask: "Did I protect the blocks?" },
  { key: "shippedScore", label: "Shipped", ask: "Did I ship something?" },
  { key: "oneProjectScore", label: "One focus", ask: "Did I stay on one project?" },
] as const;
type ScoreKey = (typeof DIMENSIONS)[number]["key"];
const full = (s: Card) => DIMENSIONS.every((d) => s[d.key] != null);

/** Render with `key={weekStart}`: scores never carry from one week to the next. */
export function WeeklyScorecard({ weekStart }: { weekStart: string }) {
  const { scorecard, scorecards, loadScorecard, loadScorecards, saveScorecard } = useProductivity();
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState<Partial<Record<ScoreKey, number>>>({});
  const unsaved = useRef<WeeklyScorecardInput | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    let gone = false;
    loadScorecard(weekStart).then(() => { if (!gone) setReady(true); });
    loadScorecards();
    return () => {
      gone = true;
      clearTimeout(timer.current);
      if (unsaved.current) saveScorecard(unsaved.current);
      unsaved.current = null;
    };
  }, [weekStart, loadScorecard, loadScorecards, saveScorecard]);

  const stored = scorecard?.weekStart === weekStart ? scorecard : null;
  const score = (key: ScoreKey) => pending[key] ?? stored?.[key];

  function rate(key: ScoreKey, value: number) {
    const next = { ...pending, [key]: value };
    setPending(next);
    unsaved.current = {
      weekStart,
      deepWorkScore: stored?.deepWorkScore,
      shippedScore: stored?.shippedScore,
      oneProjectScore: stored?.oneProjectScore,
      notes: stored?.notes,
      ...next,
    };
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (unsaved.current) saveScorecard(unsaved.current);
      unsaved.current = null;
    }, 600);
  }

  const scores = DIMENSIONS.map((d) => score(d.key)).filter((v): v is number => v != null);
  const average = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

  // Fully scored weeks in a row before this one.
  const past = scorecards.filter((s) => s.weekStart < weekStart).sort((a, b) => b.weekStart.localeCompare(a.weekStart));
  const gap = past.findIndex((s) => !full(s));
  const streak = gap === -1 ? past.length : gap;

  return (
    <Tile hue={HUES.violet} level={average / 5} label="Week score">
      <TileHead title="Week score">
        <p>{average ? <><Rolling text={average.toFixed(1)} /> of 5</> : `From ${format(parseISO(weekStart), "d MMM")}`}</p>
      </TileHead>
      <div className="jn-scores">
        {DIMENSIONS.map(({ key, label, ask }) => {
          const now = score(key) ?? 0;
          return (
            <div key={key} role="group" aria-label={ask}>
              <span><b>{label}</b>{ask}</span>
              <div className="jn-drops">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" disabled={!ready} aria-label={`${n} of 5`} aria-pressed={now === n} data-in={n <= now}
                    onClick={(e) => { rate(key, n); burstFrom(e.currentTarget, [HUES.violet.color, INK, "#ffffff"], 4 + n * 3, 0.5 + n * 0.12); }}>
                    <i style={{ transitionDelay: `${n * 35}ms` }} />
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {streak > 0 && <p className="jn-none">{streak} {streak === 1 ? "week" : "weeks"} scored in a row before this one.</p>}
    </Tile>
  );
}
