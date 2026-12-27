"use client";
import { format, parseISO } from "date-fns";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { countBits, dayMask, restDays, shiftDay, weekOf, type Logs } from "@/lib/vision-board";
import type { SyncState } from "./store";
import { DayPie } from "./parts";

const SYNC: Record<SyncState, string> = {
  loading: "Loading",
  saving: "Saving",
  synced: "Saved",
  offline: "Saved on this device, will sync when Supabase is reachable",
  "no-table": "Saved on this device only. Run migration 0017 in Supabase to sync.",
};

export function DayBar({ logs, date, today, sync, onPick }: {
  logs: Logs; date: string; today: string; sync: SyncState; onPick: (d: string) => void;
}) {
  const week = weekOf(date);
  const restOn = restDays(logs);
  const next = shiftDay(date, 7);
  return (
    <nav className="vb-daybar" aria-label="Day to log">
      <div className="vb-daybar-title">
        <h2>{format(parseISO(date), "EEEE d MMMM")}</h2>
        <p data-warn={sync === "no-table" || sync === "offline"} aria-live="polite">{SYNC[sync]}</p>
      </div>
      <div className="vb-days">
        <button type="button" className="vb-arrow" aria-label="Previous week" onClick={() => onPick(shiftDay(date, -7))}><ChevronLeft size={20} /></button>
        {week.map((d) => {
          const mask = dayMask(logs, d, restOn);
          return (
            <button
              key={d}
              type="button"
              className="vb-day"
              disabled={d > today}
              aria-current={d === date ? "date" : undefined}
              aria-label={`${format(parseISO(d), "EEEE d MMMM")}, ${countBits(mask)} of 6 goals moved`}
              onClick={() => onPick(d)}
            >
              {d === date && <motion.span layoutId="vb-day-pill" className="vb-day-pill" transition={{ type: "spring", stiffness: 420, damping: 30 }} />}
              <span className="vb-day-in">
                <DayPie mask={mask} />
                <span>{format(parseISO(d), "EEE")}</span>
              </span>
            </button>
          );
        })}
        <button
          type="button" className="vb-arrow" aria-label="Next week"
          disabled={week[6] >= today}
          onClick={() => onPick(next > today ? today : next)}
        ><ChevronRight size={20} /></button>
        <button type="button" className="vb-today" disabled={date === today} onClick={() => onPick(today)}>Today</button>
      </div>
    </nav>
  );
}
