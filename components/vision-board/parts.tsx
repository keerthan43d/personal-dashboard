"use client";
/** Pieces only the vision board uses. */
import { useState } from "react";
import { motion } from "framer-motion";
import { Tile as BaseTile } from "@/components/kinetic/parts";
import {
  BUSINESS, GOALS, GOAL_ORDER, amountText, monthTotals, yearMonths,
  type BusinessKey, type GoalKey, type Logs,
} from "@/lib/vision-board";

/** Goal tile: a pale vessel that fills with the goal's colour. */
export function Tile({ goal, ...rest }: { goal: GoalKey; level: number; wide?: boolean; children: React.ReactNode }) {
  return <BaseTile hue={GOALS[goal]} label={GOALS[goal].name} {...rest} />;
}

/** Six slices, one per goal, coloured when that goal moved. */
export function DayPie({ mask, size = 26 }: { mask: number; size?: number }) {
  const at = (i: number) => {
    const a = (i / GOAL_ORDER.length) * Math.PI * 2 - Math.PI / 2;
    return `${(10 * Math.cos(a)).toFixed(3)} ${(10 * Math.sin(a)).toFixed(3)}`;
  };
  return (
    <svg width={size} height={size} viewBox="-11 -11 22 22" aria-hidden>
      {GOAL_ORDER.map((g, i) => {
        const on = !!(mask & (1 << i));
        return (
          <motion.path
            key={g}
            d={`M0 0 L${at(i)} A10 10 0 0 1 ${at(i + 1)}Z`}
            stroke="#000"
            strokeWidth={0.8}
            initial={false}
            animate={{ fill: on ? GOALS[g].color : "#3A3846", scale: on ? [1.5, 1] : 1 }}
            transition={{ duration: 0.45, ease: "backOut" }}
            style={{ transformOrigin: "0px 0px" }}
          />
        );
      })}
    </svg>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Twelve months of 2027 against the monthly target. */
export function MonthBars({ logs, goal, month }: { logs: Logs; goal: BusinessKey; month: string }) {
  const [active, setActive] = useState<number | null>(null);
  const { target } = BUSINESS[goal];
  const values = yearMonths.map((m) => monthTotals(logs, goal, m).amount);
  const top = Math.max(target * 1.15, ...values);
  const text = (i: number) => `${MONTHS[i]}: ${amountText(goal, values[i])}, ${Math.round((values[i] / target) * 100)}% of target`;
  return (
    <div className="vb-months">
      <p>{active === null ? "2027 month by month" : text(active)}</p>
      <div className="vb-bars" onPointerLeave={() => setActive(null)} aria-hidden>
        <span className="vb-target" style={{ bottom: `${(target / top) * 100}%` }} />
        {values.map((v, i) => (
          <div key={i} className="vb-bar" data-now={yearMonths[i] === month} onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)}>
            <motion.span
              initial={false}
              animate={{ height: `${Math.max(v ? 3 : 0, (v / top) * 100)}%` }}
              transition={{ type: "spring", stiffness: 120, damping: 14 }}
            />
          </div>
        ))}
      </div>
      <div className="vb-bar-names" aria-hidden>
        {MONTHS.map((m, i) => <span key={m} data-now={yearMonths[i] === month}>{m[0]}</span>)}
      </div>
      <ul className="sr-only">{values.map((_, i) => <li key={i}>{text(i)}</li>)}</ul>
    </div>
  );
}
