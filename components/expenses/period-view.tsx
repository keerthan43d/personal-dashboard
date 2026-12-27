"use client";
import { useState } from "react";
import { addDays, addMonths, eachDayOfInterval, endOfMonth, format, parseISO, startOfMonth, startOfWeek } from "date-fns";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Rolling } from "@/components/kinetic/parts";
import { formatMoney } from "@/lib/utils/format";
import type { Expense } from "@/lib/db/expenses-repository";
import { useExpensesStore } from "./expenses-store";
import { CATEGORY_ICONS } from "./constants";

const iso = (d: Date) => format(d, "yyyy-MM-dd");
const sum = (list: Expense[], type: Expense["type"]) => list.reduce((a, e) => (e.type === type ? a + e.amount : a), 0);
const spring = { type: "spring", stiffness: 170, damping: 15 } as const;

/** This week or a whole month: totals, spend per day, spend per category. */
export function PeriodView({ kind, today }: { kind: "weekly" | "monthly"; today: string }) {
  const expenses = useExpensesStore((s) => s.expenses);
  const [offset, setOffset] = useState(0);
  const [hover, setHover] = useState<string | null>(null);

  const now = parseISO(today);
  const start = kind === "weekly" ? startOfWeek(now, { weekStartsOn: 1 }) : startOfMonth(addMonths(now, offset));
  const days = eachDayOfInterval({ start, end: kind === "weekly" ? addDays(start, 6) : endOfMonth(start) }).map((d) => {
    const list = expenses.filter((e) => e.spentAt === iso(d));
    return { date: iso(d), day: d, count: list.length, spent: sum(list, "expense") };
  });
  const list = expenses.filter((e) => e.spentAt >= days[0].date && e.spentAt <= days[days.length - 1].date);
  const spent = sum(list, "expense");
  const income = sum(list, "income");
  const peak = Math.max(1, ...days.map((d) => d.spent));

  const byCategory = new Map<string, number>();
  for (const e of list) if (e.type === "expense") byCategory.set(e.category || "Other", (byCategory.get(e.category || "Other") ?? 0) + e.amount);
  const categories = [...byCategory].sort((a, b) => b[1] - a[1]);
  const read = days.find((d) => d.date === hover);

  return (
    <div className="ex-period">
      <div className="ex-title">
        <h2>{kind === "weekly" ? "This week" : format(start, "MMMM yyyy")}</h2>
        {kind === "monthly" && (
          <div className="vb-line">
            <button type="button" className="vb-round" aria-label="Previous month" onClick={() => setOffset(offset - 1)}><ChevronLeft size={22} /></button>
            <button type="button" className="vb-round" aria-label="Next month" onClick={() => setOffset(offset + 1)}><ChevronRight size={22} /></button>
          </div>
        )}
      </div>
      <div className="ex-totals">
        <p><Rolling text={formatMoney(spent)} /><span>Spent</span></p>
        <p><Rolling text={formatMoney(income)} /><span>Came in</span></p>
        {kind === "weekly"
          ? <p><Rolling text={formatMoney(Math.round(spent / 7))} /><span>Spent per day on average</span></p>
          : <p><Rolling text={`${income < spent ? "−" : ""}${formatMoney(Math.abs(income - spent))}`} /><span>{income < spent ? "Short" : "Left over"}</span></p>}
      </div>

      <section className="ex-panel" aria-label="Spent per day">
        <header><h3>Spent per day</h3><p>{read ? `${longDay(read.day)}: ${formatMoney(read.spent)}` : `Highest day ${formatMoney(spent ? peak : 0)}`}</p></header>
        <div className="ex-bars" data-kind={kind} onMouseLeave={() => setHover(null)} aria-hidden>
          {days.map((d, i) => (
            <div key={d.date} data-today={d.date === today} data-hover={hover === d.date} onMouseEnter={() => setHover(d.date)} onClick={() => setHover(d.date)}>
              <motion.i initial={{ scaleY: 0 }} animate={{ scaleY: d.spent / peak }} transition={{ ...spring, delay: i * 0.018 }} />
              <span>{kind === "weekly" ? format(d.day, "EEE") : i % 5 === 0 ? i + 1 : ""}</span>
            </div>
          ))}
        </div>
        <ul className="sr-only">{days.filter((d) => d.count).map((d) => <li key={d.date}>{longDay(d.day)}: {formatMoney(d.spent)}</li>)}</ul>
      </section>

      {categories.length > 0 && (
        <section className="ex-panel" aria-label="Spent by category">
          <header><h3>Where it went</h3></header>
          <ul className="ex-cat-bars">
            {categories.map(([name, value], i) => {
              const Icon = CATEGORY_ICONS[name] ?? CATEGORY_ICONS.Other;
              return (
                <li key={name}>
                  <Icon size={20} aria-hidden /><b>{name}</b>
                  <span className="ex-track"><motion.i initial={{ scaleX: 0 }} animate={{ scaleX: value / categories[0][1] }} transition={{ ...spring, delay: 0.15 + i * 0.06 }} /></span>
                  <span>{formatMoney(value)}</span><small>{Math.round((value / spent) * 100)}%</small>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

const longDay = (d: Date) => format(d, "EEE d MMM");
