/**
 * Vision Board 2027: goals and the maths behind them.
 * Pure functions only. Dates are local "yyyy-MM-dd" strings, weeks run Mon to Sun.
 */
import { addDays, format, getDaysInMonth, parseISO, startOfWeek } from "date-fns";

export const YEAR = 2027;

export type BusinessKey = "metametics" | "lodge" | "solanki";
export type GoalKey = BusinessKey | "udemy" | "fitness" | "books";
export type ClassKey = "grappling" | "mma" | "lifting";
export type SubGoalKey = "thailand" | "japan" | "be6" | "wako";

export type VisionLog = {
  date: string;
  goal: GoalKey;
  amount: number;
  minutes: number;
  note: string;
  classes: ClassKey[];
  rest: boolean;
};
export type Logs = Record<string, VisionLog>;
export type SubGoalState = { stage: number; month: string };

type GoalBase = { name: string; color: string; pale: string };
export const GOALS: Record<GoalKey, GoalBase> = {
  metametics: { name: "Metametics", color: "#FFB21A", pale: "#FFE9BD" },
  udemy: { name: "Udemy", color: "#1FC59A", pale: "#C4F0E3" },
  fitness: { name: "Fitness", color: "#FF6B4F", pale: "#FFD3CA" },
  lodge: { name: "Lodge", color: "#9A7BFF", pale: "#DED4FF" },
  solanki: { name: "Solanki Eye Hospital", color: "#7FE0F5", pale: "#DDF7FC" },
  books: { name: "Books", color: "#FF7DBE", pale: "#FFD7EA" },
};
/** Bit order used for the per-day mask, and slice order in the day pies. */
export const GOAL_ORDER: GoalKey[] = ["metametics", "udemy", "fitness", "lodge", "solanki", "books"];
export const FULL_MASK = (1 << GOAL_ORDER.length) - 1;

export const BUSINESS: Record<BusinessKey, { target: number; amountLabel: string }> = {
  metametics: { target: 500_000, amountLabel: "Revenue" },
  lodge: { target: 600_000, amountLabel: "Revenue" },
  solanki: { target: 1_300_000, amountLabel: "Revenue" },
};
export const isBusiness = (g: GoalKey): g is BusinessKey => g in BUSINESS;

export const CLASSES: { key: ClassKey; label: string; perWeek: number }[] = [
  { key: "grappling", label: "Grappling", perWeek: 4 },
  { key: "mma", label: "MMA", perWeek: 5 },
  { key: "lifting", label: "Weights", perWeek: 3 },
];
export const CLASSES_PER_WEEK = CLASSES.reduce((n, c) => n + c.perWeek, 0); // 12
export const ATTENDANCE_GOAL = 0.75;
export const CLASSES_TO_HIT = Math.ceil(CLASSES_PER_WEEK * ATTENDANCE_GOAL); // 9

export const PAGES_PER_WEEK = 200;
export const UDEMY_MINUTES_PER_WEEK = 3 * 60;

export const SUB_GOALS: Record<SubGoalKey, { title: string; stages: [string, string, string, string]; done: string }> = {
  thailand: { title: "Thailand", stages: ["Dream", "Plan", "Booked", "Been"], done: "Been there" },
  japan: { title: "Japan", stages: ["Dream", "Plan", "Booked", "Been"], done: "Been there" },
  be6: { title: "BE 6 electric", stages: ["Dream", "Saving", "Booked", "Home"], done: "It's mine" },
  wako: { title: "WAKO India gold", stages: ["Training", "Entered", "Fighting", "Gold"], done: "Champion" },
};
export const SUB_GOAL_ORDER: SubGoalKey[] = ["thailand", "japan", "be6", "wako"];

// ─── Dates ────────────────────────────────────────────────────
export const iso = (d: Date) => format(d, "yyyy-MM-dd");
export const logKey = (date: string, goal: GoalKey) => `${date}|${goal}`;
export const shiftDay = (date: string, n: number) => iso(addDays(parseISO(date), n));

export function weekOf(date: string): string[] {
  const start = startOfWeek(parseISO(date), { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) => iso(addDays(start, i)));
}

export function emptyLog(date: string, goal: GoalKey): VisionLog {
  return { date, goal, amount: 0, minutes: 0, note: "", classes: [], rest: false };
}
export const getLog = (logs: Logs, date: string, goal: GoalKey) =>
  logs[logKey(date, goal)] ?? emptyLog(date, goal);

// ─── Rest day ─────────────────────────────────────────────────
/** The rest day picked for the week containing a date, or null. It is never filled in for you. */
export function restDays(logs: Logs): (date: string) => string | null {
  const byWeek = new Map<string, string>();
  for (const l of Object.values(logs)) if (l.goal === "fitness" && l.rest) byWeek.set(weekOf(l.date)[0], l.date);
  return (date) => byWeek.get(weekOf(date)[0]) ?? null;
}

// ─── Did a goal move on a day? ────────────────────────────────
export function hasEntry(l: VisionLog | undefined): boolean {
  return !!l && (l.amount > 0 || l.minutes > 0 || l.classes.length > 0 || l.note.trim() !== "");
}

/** 6-bit mask of goals moved. A rest day counts for fitness once anything else is logged. */
export function dayMask(logs: Logs, date: string, restOn: (d: string) => string | null): number {
  let mask = 0;
  GOAL_ORDER.forEach((g, i) => {
    if (hasEntry(logs[logKey(date, g)])) mask |= 1 << i;
  });
  if (mask && restOn(date) === date) mask |= 1 << GOAL_ORDER.indexOf("fitness");
  return mask;
}

export function countBits(mask: number): number {
  let n = 0;
  for (let m = mask; m; m >>= 1) n += m & 1;
  return n;
}

/** Days in a row with anything logged. An empty today doesn't break it yet. */
export function streak(logs: Logs, today: string): number {
  const logged = (d: string) => GOAL_ORDER.some((g) => hasEntry(logs[logKey(d, g)]));
  let d = logged(today) ? today : shiftDay(today, -1);
  let n = 0;
  while (logged(d)) {
    n++;
    d = shiftDay(d, -1);
  }
  return n;
}

// ─── Monthly business goals ───────────────────────────────────
export function monthTotals(logs: Logs, goal: GoalKey, month: string) {
  const days = getDaysInMonth(parseISO(`${month}-01`));
  let amount = 0;
  let minutes = 0;
  for (let i = 1; i <= days; i++) {
    const l = logs[logKey(`${month}-${String(i).padStart(2, "0")}`, goal)];
    if (l) {
      amount += l.amount;
      minutes += l.minutes;
    }
  }
  return { amount, minutes };
}

/** Days left in the month counting `today`; 0 once the month is over. */
export function daysLeft(month: string, today: string): number {
  if (month !== today.slice(0, 7)) return 0;
  return getDaysInMonth(parseISO(today)) - parseISO(today).getDate() + 1;
}

export const yearMonths = Array.from({ length: 12 }, (_, i) => `${YEAR}-${String(i + 1).padStart(2, "0")}`);

// ─── Weekly goals ─────────────────────────────────────────────
export function weekClasses(logs: Logs, date: string) {
  const byClass: Record<ClassKey, number> = { grappling: 0, mma: 0, lifting: 0 };
  let total = 0;
  for (const d of weekOf(date)) {
    for (const c of getLog(logs, d, "fitness").classes) {
      byClass[c]++;
      total++;
    }
  }
  return { byClass, total };
}

export const weekPages = (logs: Logs, date: string) =>
  weekOf(date).reduce((n, d) => n + getLog(logs, d, "books").amount, 0);
export const weekUdemy = (logs: Logs, date: string) =>
  weekOf(date).reduce((n, d) => n + getLog(logs, d, "udemy").minutes, 0);

/**
 * Attendance since the first class logged in 2027: classes attended over classes
 * planned so far (12 a week, spread over the days that aren't the rest day). Today only counts once a
 * class is logged. Null before there is anything to measure.
 */
export function yearAttendance(logs: Logs, today: string): number | null {
  const start = `${YEAR}-01-01`;
  const end = today > `${YEAR}-12-31` ? `${YEAR}-12-31` : today;
  const first = Object.values(logs)
    .filter((l) => l.goal === "fitness" && l.classes.length > 0 && l.date >= start && l.date <= end)
    .map((l) => l.date)
    .sort()[0];
  if (!first) return null;

  const restOn = restDays(logs);
  let attended = 0;
  let planned = 0;
  for (let d = first; d <= end; d = shiftDay(d, 1)) {
    const n = getLog(logs, d, "fitness").classes.length;
    attended += n;
    const rest = restOn(d);
    if (rest !== d && (d !== today || n > 0)) planned += CLASSES_PER_WEEK / (rest ? 6 : 7);
  }
  return planned ? Math.min(1, attended / planned) : null;
}

/** Weeks with at least one day in 2027 where a weekly goal was met. */
export function weeksHit(logs: Logs, goal: "books" | "udemy"): number {
  const target = goal === "books" ? PAGES_PER_WEEK : UDEMY_MINUTES_PER_WEEK;
  const byWeek = new Map<string, number>();
  for (const l of Object.values(logs)) {
    const n = goal === "books" ? l.amount : l.minutes;
    if (l.goal !== goal || !n) continue;
    const w = weekOf(l.date)[0];
    byWeek.set(w, (byWeek.get(w) ?? 0) + n);
  }
  return [...byWeek].filter(([w, n]) => n >= target && weekOf(w).some((d) => d.startsWith(String(YEAR)))).length;
}

/** Progress of a goal in the period (month or week) that contains `date`. */
export function progress(logs: Logs, goal: GoalKey, date: string): { value: number; target: number } {
  if (isBusiness(goal)) {
    return { value: monthTotals(logs, goal, date.slice(0, 7)).amount, target: BUSINESS[goal].target };
  }
  if (goal === "fitness") return { value: weekClasses(logs, date).total, target: CLASSES_TO_HIT };
  if (goal === "udemy") return { value: weekUdemy(logs, date), target: UDEMY_MINUTES_PER_WEEK };
  return { value: weekPages(logs, date), target: PAGES_PER_WEEK };
}

// ─── Formatting ───────────────────────────────────────────────
const num = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 0 });
export const inr = (n: number) => `₹${num(n)}`;
export const amountText = (goal: GoalKey, n: number) => {
  return goal === "books" ? `${num(n)} pages` : inr(n);
};
export function timeText(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m}m`;
  return m ? `${h}h ${m}m` : `${h}h`;
}
