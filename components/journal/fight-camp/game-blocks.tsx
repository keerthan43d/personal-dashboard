"use client";
import { useState } from "react";
import { Check, Trophy } from "lucide-react";
import { Rolling, Tile, TileHead } from "@/components/kinetic/parts";
import { HUES } from "@/components/kinetic/hues";
import type { Achievement, Attributes, DaySummary, Game, TechCard } from "@/lib/fight-camp-game";
import { Bar } from "./bits";

export function XpTile({ day }: { day: DaySummary }) {
  return (
    <Tile hue={HUES.stone} level={day.earned / day.goal} label="XP for this day">
      <TileHead title="XP for this day" />
      <p className="vb-big"><Rolling text={day.earned.toLocaleString("en-IN")} /><em>of {day.goal.toLocaleString("en-IN")}</em></p>
      <ul className="fc-quests">
        {day.quests.map((q) => <li key={q.label} data-done={q.done}><i aria-hidden>{q.done && <Check size={18} strokeWidth={3.5} />}</i><span>{q.label}{q.done && <span className="sr-only">, done</span>}</span><b>+{q.xp}</b></li>)}
      </ul>
    </Tile>
  );
}

const ATTRS: { key: keyof Attributes; label: string }[] = [
  { key: "striking", label: "Striking" }, { key: "grappling", label: "Grappling" }, { key: "strength", label: "Strength" },
  { key: "conditioning", label: "Conditioning" }, { key: "discipline", label: "Discipline" },
];
export function FighterTile({ game: g }: { game: Game }) {
  return (
    <Tile hue={HUES.marigold} level={(g.ovrVal - 40) / 59} label="Fighter rating">
      <TileHead title="Fighter rating">{g.ovrDelta !== 0 && <p>{Math.abs(g.ovrDelta)} {g.ovrDelta > 0 ? "up" : "down"} this week</p>}</TileHead>
      <p className="vb-big"><Rolling text={String(g.ovrVal)} /><em>out of 99</em></p>
      <div className="fc-bars">{ATTRS.map(({ key, label }) => <Bar key={key} value={g.attrs[key] / 99} right={g.attrs[key]}>{label}</Bar>)}</div>
      {g.note && <p className="fc-gap">{g.note}</p>}
    </Tile>
  );
}

export function TechniqueTile({ cards, conquered }: { cards: TechCard[]; conquered: number }) {
  const [all, setAll] = useState(false);
  const shown = all ? cards : cards.slice(0, 6);
  return (
    <Tile hue={HUES.sky} level={cards.length ? conquered / cards.length : 0} wide label="Techniques to work on">
      <TileHead title="Techniques to work on">{conquered > 0 && <p>{conquered} conquered</p>}</TileHead>
      {!cards.length && <p className="fc-gap">Add mistakes and fixes when you log MMA. They collect here until you go three sessions clean.</p>}
      <ul className="fc-techs">
        {shown.map((c) => (
          <li key={c.text} data-done={c.done}>
            <b>{c.text}</b>
            <span>{c.done ? "Conquered" : c.type === "fix" ? `Fixing, ${c.progress} of 3 clean sessions` : c.type === "technique" ? "Technique to drill" : `Mistake, seen ${c.count === 1 ? "once" : `${c.count} times`}`}</span>
            {c.type === "fix" && <i aria-hidden>{[0, 1, 2].map((n) => <u key={n} data-on={c.done || n < (c.progress ?? 0)} />)}</i>}
          </li>
        ))}
      </ul>
      {cards.length > 6 && <button type="button" className="vb-btn fc-more" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${cards.length}`}</button>}
    </Tile>
  );
}

const HOW: Record<string, string> = {
  "first-blood": "Win your first day", "iron-gut": "Hit protein 7 days in a row", "two-a-day": "Do MMA and gym on 10 days",
  cardio: "Spar 30 rounds in a week", "pr-hunter": "Set 5 personal bests", "boss-slayer": "Knock out 4 bosses in a row",
  "flawless-week": "7 flawless days in a row", "cut-complete": "Reach your target weight", unbreakable: "Keep a 21 day streak", student: "Conquer 5 techniques",
};
export function AchievementsTile({ list, earned }: { list: Achievement[]; earned: number }) {
  return (
    <Tile hue={HUES.pink} level={earned / list.length} wide label="Achievements">
      <TileHead title="Achievements"><p>{earned} of {list.length}</p></TileHead>
      <ul className="fc-medals">
        {list.map((a) => {
          const [n, of] = (a.progress ?? "0/1").split("/").map(Number);
          return (
            <li key={a.key} data-earned={a.earned}>
              <i aria-hidden style={{ "--p": `${(a.earned ? 1 : n / of) * 100}%` } as React.CSSProperties}><Trophy size={22} /></i>
              <span><b>{a.label}</b><small>{HOW[a.key]}{a.earned ? ". Earned" : a.progress ? `. ${n} of ${of} so far` : ""}</small></span>
            </li>
          );
        })}
      </ul>
    </Tile>
  );
}
