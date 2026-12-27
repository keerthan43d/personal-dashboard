"use client";
import { useEffect, useMemo, useState } from "react";
import { differenceInCalendarDays, parseISO } from "date-fns";
import { KineticPage, useToday } from "@/components/kinetic/page";
import { Rolling } from "@/components/kinetic/parts";
import { YEAR, countBits, dayMask, restDays, shiftDay, streak } from "@/lib/vision-board";
import { useVisionBoard } from "./store";
import { YearCanvas } from "./year-canvas";
import { DayBar } from "./day-bar";
import { BooksTile, BusinessTile, FitnessTile } from "./tiles";
import { WorkLog } from "./work-log";
import { SubGoals } from "./sub-goals";
import "./vision-board.css";

export function VisionBoard() {
  const { logs, sync, load } = useVisionBoard();
  const today = useToday();
  const [picked, setPicked] = useState<string | null>(null);
  const date = picked ?? today;
  const pick = (d: string) => setPicked(d === today ? null : d);

  useEffect(() => {
    load();
    window.addEventListener("online", load);
    return () => window.removeEventListener("online", load);
  }, [load]);

  const masks = useMemo(() => {
    const restOn = restDays(logs);
    return Array.from({ length: 365 }, (_, i) => dayMask(logs, shiftDay(`${YEAR}-01-01`, i), restOn));
  }, [logs]);

  const moved = countBits(dayMask(logs, today, restDays(logs)));
  const run = streak(logs, today);
  const untilStart = differenceInCalendarDays(parseISO(`${YEAR}-01-01`), parseISO(today));
  const untilEnd = differenceInCalendarDays(parseISO(`${YEAR}-12-31`), parseISO(today));
  const tile = { logs, date, today };

  return (
    <KineticPage title={`Vision Board ${YEAR}`}>
      <section className="vb-hero" aria-label={`${YEAR} at a glance`}>
        <YearCanvas masks={masks} today={today} selected={date} onPick={pick} />
        <dl className="vb-facts">
          <div>
            <dd><Rolling text={String(Math.max(0, untilStart > 0 ? untilStart : untilEnd))} /></dd>
            <dt>{untilStart > 0 ? `days until ${YEAR}. Anything you log now is a warm-up.` : `days left in ${YEAR}`}</dt>
          </div>
          <div>
            <dd><Rolling text={`${moved}/6`} /></dd>
            <dt>goals moved today</dt>
          </div>
          <div>
            <dd><Rolling text={String(run)} /></dd>
            <dt>{run === 1 ? "day" : "days"} logged in a row</dt>
          </div>
        </dl>
      </section>

      <DayBar logs={logs} date={date} today={today} sync={sync} onPick={pick} />

      <div className="vb-grid">
        <BusinessTile goal="metametics" {...tile} />
        <BusinessTile goal="subbi" {...tile} />
        <FitnessTile {...tile} />
        <BusinessTile goal="lodge" {...tile} />
        <BusinessTile goal="solanki" {...tile} />
        <BooksTile {...tile} />
      </div>

      <WorkLog logs={logs} month={date.slice(0, 7)} onPick={pick} />
      <SubGoals />
    </KineticPage>
  );
}
