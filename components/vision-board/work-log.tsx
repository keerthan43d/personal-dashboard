"use client";
/** Everything worked on in the selected month, so effort sits next to results. */
import { useState } from "react";
import { format, parseISO } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import {
  BUSINESS, GOALS, amountText, hasEntry, isBusiness, monthTotals, timeText,
  type BusinessKey, type Logs,
} from "@/lib/vision-board";

const KEYS = Object.keys(BUSINESS) as BusinessKey[];

export function WorkLog({ logs, month, onPick }: { logs: Logs; month: string; onPick: (d: string) => void }) {
  const [goal, setGoal] = useState<BusinessKey>("metametics");
  const rows = Object.values(logs)
    .filter((l) => l.goal === goal && l.date.startsWith(month) && isBusiness(l.goal) && hasEntry(l))
    .sort((a, b) => b.date.localeCompare(a.date));
  const { amount, minutes } = monthTotals(logs, goal, month);
  const longest = Math.max(1, ...rows.map((r) => r.minutes));

  return (
    <section className="vb-log" aria-labelledby="vb-log-title">
      <h2 id="vb-log-title" className="vb-h">Work log, {format(parseISO(`${month}-01`), "MMMM yyyy")}</h2>
      <div className="vb-tabs" role="group" aria-label="Goal">
        {KEYS.map((k) => (
          <button key={k} type="button" aria-pressed={k === goal} onClick={() => setGoal(k)}>
            {k === goal && <motion.span layoutId="vb-tab-pill" className="vb-tab-pill" style={{ background: GOALS[k].color }} transition={{ type: "spring", stiffness: 400, damping: 30 }} />}
            <span>{GOALS[k].name}</span>
          </button>
        ))}
      </div>
      {rows.length > 0 && (
        <p className="vb-log-sum">{timeText(minutes)} across {rows.length} {rows.length === 1 ? "day" : "days"}, {amountText(goal, amount)} so far.</p>
      )}
      <ul>
        <AnimatePresence initial={false}>
          {rows.map((r, i) => (
            <motion.li
              key={`${r.goal}${r.date}`}
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0, transition: { delay: Math.min(i, 12) * 0.03 } }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
            >
              <button type="button" onClick={() => onPick(r.date)} aria-label={`Open ${format(parseISO(r.date), "d MMMM")}`}>
                <span className="vb-log-date">{format(parseISO(r.date), "EEE d")}</span>
                <span className="vb-log-time">
                  <motion.i style={{ background: GOALS[goal].color }} initial={{ scaleX: 0 }} animate={{ scaleX: r.minutes / longest }} />
                  <span>{r.minutes ? timeText(r.minutes) : "No time logged"}</span>
                </span>
                <span className="vb-log-note">{r.note.trim() || "No note"}</span>
                <span className="vb-log-amt">{r.amount ? amountText(goal, r.amount) : ""}</span>
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {rows.length === 0 && <p className="vb-empty">Nothing logged for {GOALS[goal].name} this month. Add time or a note in its tile above and it shows up here.</p>}
    </section>
  );
}
