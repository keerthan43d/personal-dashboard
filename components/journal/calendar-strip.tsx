"use client";
/** Month of days, each coloured by its mood. */
import { useState } from "react";
import { addMonths, eachDayOfInterval, endOfMonth, format, getDay, isToday, startOfMonth, subMonths } from "date-fns";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { MOOD_COLORS, MOOD_LABELS } from "@/lib/journal-constants";
import type { JournalEntry } from "@/lib/db/schemas";

interface Props {
  entries: JournalEntry[];
  activeDate: string;
  currentMonth: Date;
  onPick: (date: string) => void;
}

const DAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

export function CalendarStrip({ entries, activeDate, currentMonth, onPick }: Props) {
  // The arrows browse freely; picking a day in another month brings the view along.
  const pickedMonth = format(currentMonth, "yyyy-MM");
  const [view, setView] = useState({ from: pickedMonth, month: currentMonth });
  if (view.from !== pickedMonth) setView({ from: pickedMonth, month: currentMonth });
  const month = view.month;
  const browse = (m: Date) => setView((v) => ({ ...v, month: m }));

  const start = startOfMonth(month);
  const days = eachDayOfInterval({ start, end: endOfMonth(month) });
  const byDate = new Map(entries.map((e) => [e.date, e]));

  return (
    <div className="jn-cal">
      <div className="jn-cal-head">
        <button type="button" className="vb-round" aria-label="Previous month" onClick={() => browse(subMonths(month, 1))}><ChevronLeft size={18} /></button>
        <h2 aria-live="polite">{format(month, "MMMM yyyy")}</h2>
        <button type="button" className="vb-round" aria-label="Next month" onClick={() => browse(addMonths(month, 1))}><ChevronRight size={18} /></button>
      </div>
      <div className="jn-cal-grid">
        {DAY_LABELS.map((d, i) => <span key={i} className="jn-cal-dow" aria-hidden>{d}</span>)}
        {days.map((day, i) => {
          const date = format(day, "yyyy-MM-dd");
          const entry = byDate.get(date);
          const mood = entry?.mood;
          const active = date === activeDate;
          return (
            <button
              key={date}
              type="button"
              className="jn-cal-day"
              style={i === 0 ? { gridColumnStart: getDay(start) + 1 } : undefined}
              aria-current={active ? "date" : undefined}
              aria-label={`${format(day, "EEEE d MMMM")}${mood ? `, ${MOOD_LABELS[mood]}` : entry ? ", written" : ""}`}
              data-today={isToday(day)}
              onClick={() => onPick(date)}
            >
              {active && <motion.span layoutId="jn-cal-ring" className="jn-cal-ring" transition={{ type: "spring", stiffness: 420, damping: 28 }} />}
              <motion.span
                className="jn-cal-dot"
                data-on={!!entry}
                initial={{ scale: 0 }}
                animate={{ scale: 1, backgroundColor: mood ? MOOD_COLORS[mood] : entry ? "#C9C4D6" : "#1C1A26" }}
                transition={{ type: "spring", stiffness: 380, damping: 16, delay: i * 0.012 }}
              >
                {format(day, "d")}
              </motion.span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
