"use client";
import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import { Flame, Shield } from "lucide-react";
import { Rolling, Tile } from "@/components/kinetic/parts";
import { HUES } from "@/components/kinetic/hues";
import type { Camp, Session } from "@/lib/db/fight-camp-repository";
import type { Game } from "@/lib/fight-camp-game";
import { Bar } from "./bits";
import { HeavyBag } from "./heavy-bag";

const num = (n: number) => n.toLocaleString("en-IN");
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function CampHero({ camp, game: g, sessions, today, viewed }: { camp: Camp; game: Game; sessions: Session[]; today: string; viewed: string }) {
  const day = differenceInCalendarDays(parseISO(today), parseISO(camp.startDate)) + 1;
  const over = day > camp.lengthDays;
  const { boss } = g;
  return (
    <Tile hue={HUES.coral} level={Math.max(0.05, Math.min(1, day / camp.lengthDays))} wide label={camp.name}>
      <div className="fc-hero">
        <div className="fc-hero-main">
          <h3>{camp.name}</h3>
          {day < 1
            ? <p className="fc-day">Starts in {count(1 - day, "day")}</p>
            : <p className="fc-day">{over ? "All " : "Day "}<Rolling text={String(over ? camp.lengthDays : day)} />{over ? " days done" : ` of ${camp.lengthDays}`}</p>}
          <Bar value={g.level.pct / 100} right={`${num(g.level.into)} of ${num(g.level.need)} XP`}>Level {g.level.level}</Bar>
          <ul className="fc-stats">
            <li><strong>{g.record.w}</strong> won</li>
            <li><strong>{g.record.d}</strong> drawn</li>
            <li><strong>{g.record.l}</strong> lost</li>
            <li data-hot={g.streak > 0}><Flame size={24} aria-hidden /><strong>{g.streak}</strong> in a row, best {g.best}</li>
            <li title="A shield saves your streak on a lost day. You earn one for every 7 wins.">
              <span className="fc-shields" aria-hidden>{Array.from({ length: g.shields.max }, (_, i) => <Shield key={i} size={24} data-on={i < g.shields.count} />)}</span>
              {count(g.shields.count, "shield")}
            </li>
          </ul>
          <CampDays camp={camp} sessions={sessions} today={today} viewed={viewed} />
        </div>
        <div className="fc-boss">
          <HeavyBag key={boss.name} health={boss.totalHp ? boss.hpLeft / boss.totalHp : 0} hp={boss.hpLeft} down={boss.defeated} />
          <h4>{boss.name}</h4>
          <p>{boss.defeated ? "Knocked out. A new one arrives on Monday." : `${num(boss.hpLeft)} of ${num(boss.totalHp)} health, ${boss.daysLeft ? `${count(boss.daysLeft, "day")} left` : "last day"}`}</p>
        </div>
      </div>
    </Tile>
  );
}

function CampDays({ camp, sessions, today, viewed }: { camp: Camp; sessions: Session[]; today: string; viewed: string }) {
  const logged = new Set(sessions.map((s) => `${s.date}${s.kind}`));
  return (
    <div className="fc-days">
      <ol aria-label="Camp days">
        {Array.from({ length: camp.lengthDays }, (_, i) => {
          const date = addDays(parseISO(camp.startDate), i);
          const key = format(date, "yyyy-MM-dd");
          const mma = logged.has(`${key}mma`), gym = logged.has(`${key}gym`);
          const text = `Day ${i + 1}, ${format(date, "EEE d MMM")}: ${mma && gym ? "MMA and gym" : mma ? "MMA" : gym ? "gym" : key > today ? "to come" : "nothing logged"}`;
          return <li key={key} title={text} data-future={key > today} data-today={key === today} data-viewed={key === viewed}><i data-on={mma} /><i data-on={gym} /><span className="sr-only">{text}</span></li>;
        })}
      </ol>
      <p aria-hidden>Top half is MMA, bottom half is gym.</p>
    </div>
  );
}
