"use client";
/** The six measurable goals. Each tile shows progress and takes the day's entry. */
import { format, parseISO } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import { Dumbbell, HandFist, Moon, Shield } from "lucide-react";
import {
  ATTENDANCE_GOAL, BUSINESS, CLASSES, CLASSES_PER_WEEK, CLASSES_TO_HIT, GOALS, PAGES_PER_WEEK, UDEMY_MINUTES_PER_WEEK, YEAR,
  amountText, daysLeft, getLog, monthTotals, restDays, timeText,
  weekClasses, weekOf, weekPages, weekUdemy, weeksHit, yearAttendance,
  type BusinessKey, type ClassKey, type Logs,
} from "@/lib/vision-board";
import { useVisionBoard } from "./store";
import { burstFrom } from "@/components/kinetic/fx";
import { Chip, NumField, Rolling } from "@/components/kinetic/parts";
import { MonthBars, Tile } from "./parts";

type TileProps = { logs: Logs; date: string; today: string };
const dayName = (date: string, today: string) => (date === today ? "today" : format(parseISO(date), "EEE d MMM"));
const pct = (n: number) => `${Math.round(n * 100)}%`;
const DAY_MINUTES = 24 * 60;

function Head({ title, goal }: { title: string; goal: string }) {
  return (
    <header className="vb-head">
      <h2>{title}</h2>
      <p>{goal}</p>
    </header>
  );
}

// ─── Business: monthly target ─────────────────────────────────
export function BusinessTile({ goal, logs, date, today }: TileProps & { goal: BusinessKey }) {
  const patch = useVisionBoard((s) => s.patchLog);
  const { target, amountLabel } = BUSINESS[goal];
  const month = date.slice(0, 7);
  const { amount, minutes } = monthTotals(logs, goal, month);
  const log = getLog(logs, date, goal);
  const level = amount / target;
  const left = daysLeft(month, today);
  const monthName = format(parseISO(date), "MMMM");

  const perDay = (target - amount) / Math.max(1, left);
  const pace =
    level >= 1 ? `${monthName} target hit. The rest is extra.`
    : left === 0 ? `${monthName} closed at ${pct(level)}.`
    : left === 1 ? `Last day: ${amountText(goal, Math.ceil(perDay))} to go.`
    : `${amountText(goal, Math.ceil(perDay))} a day for ${left} days gets you there.`;

  const addTime = (m: number) => patch(date, goal, { minutes: Math.min(DAY_MINUTES, log.minutes + m) });
  const when = dayName(date, today);

  return (
    <Tile goal={goal} level={level}>
      <Head title={GOALS[goal].name} goal={`${amountText(goal, target)} a month`} />
      <div className="vb-big">
        <Rolling text={amountText(goal, amount)} />
        <em>{pct(level)}</em>
      </div>
      <p className="vb-pace">{pace}</p>

      <div className="vb-form">
        <div className="vb-pair">
          <NumField
            label={`${amountLabel} ${when}`}
            value={log.amount}
            max={1e9}
            prefix="₹"
            onChange={(n) => patch(date, goal, { amount: n })}
          />
          <div>
            <NumField
              label={`Time ${when}`}
              value={log.minutes / 60}
              max={24}
              suffix="hours"
              onChange={(h) => patch(date, goal, { minutes: Math.round(h * 60) })}
            />
            <div className="vb-chips">
              <Chip label="+15m" color={GOALS[goal].color} onClick={() => addTime(15)} />
              <Chip label="+30m" color={GOALS[goal].color} onClick={() => addTime(30)} />
              <Chip label="+1h" color={GOALS[goal].color} onClick={() => addTime(60)} />
            </div>
          </div>
        </div>
        <label className="vb-field">
          <span>What I worked on {when}</span>
          <textarea
            rows={2}
            value={log.note}
            onChange={(e) => patch(date, goal, { note: e.target.value })}
          />
        </label>
      </div>

      <div className="vb-foot">
        <MonthBars logs={logs} goal={goal} month={month} />
        <p className="vb-stat"><strong>{timeText(minutes)}</strong>worked in {monthName}</p>
      </div>
    </Tile>
  );
}

// ─── Fitness: weekly attendance ───────────────────────────────
const CLASS_ICON: Record<ClassKey, typeof Shield> = { grappling: Shield, mma: HandFist, lifting: Dumbbell };

export function FitnessTile({ logs, date, today }: TileProps) {
  const patch = useVisionBoard((s) => s.patchLog);
  const setRestDay = useVisionBoard((s) => s.setRestDay);
  const week = weekOf(date);
  const rest = restDays(logs)(date);
  const { byClass, total } = weekClasses(logs, date);
  const rate = Math.min(1, total / CLASSES_PER_WEEK);
  const year = yearAttendance(logs, today);

  const need = CLASSES_TO_HIT - total;
  const openDays = week.filter((d) => d >= today && d !== rest);
  const openSlots = openDays.reduce((n, d) => n + CLASSES.length - getLog(logs, d, "fitness").classes.length, 0);
  const pace =
    need <= 0 ? "You're over the 75% line this week."
    : week[6] < today ? `That week closed at ${pct(rate)}.`
    : need > openSlots ? "75% is out of reach this week. Finish strong, the count resets on Monday."
    : `${need} more ${need === 1 ? "class" : "classes"} this week clears 75%.`;

  function toggle(e: React.MouseEvent, d: string, key: ClassKey, on: boolean) {
    const classes = getLog(logs, d, "fitness").classes;
    patch(d, "fitness", { classes: on ? classes.filter((c) => c !== key) : [...classes, key] });
    if (!on) burstFrom(e.currentTarget, [GOALS.fitness.color, "#16121F", "#ffffff", "#FFB21A"], 22, 1.1);
  }

  return (
    <Tile goal="fitness" level={rate} wide>
      <div className="vb-line75" aria-hidden><span>75%</span></div>
      <div className="vb-split">
        <div>
          <Head title="Fitness" goal="75% of every class" />
          <div className="vb-big">
            <Rolling text={pct(rate)} />
            <em>{total} of {CLASSES_PER_WEEK} classes</em>
          </div>
          <p className="vb-pace">{pace}</p>
          <p className="vb-stat">
            <strong>{year === null ? "Not started" : pct(year)}</strong>
            {year === null ? `${YEAR} attendance begins with your first class` : `attendance in ${YEAR}, goal ${pct(ATTENDANCE_GOAL)}`}
          </p>
        </div>

        <div className="vb-form vb-week" role="group" aria-label="Classes this week">
          <span className="vb-corner" />
          {week.map((d) => (
            <span key={d} className="vb-dow" data-on={d === date}>
              {format(parseISO(d), "EEE")}<b>{format(parseISO(d), "d")}</b>
            </span>
          ))}
          <span className="vb-corner" />

          {CLASSES.map(({ key, label, perWeek }) => {
            const Icon = CLASS_ICON[key];
            return (
              <div key={key} className="vb-row">
                <span className="vb-row-name">{label}</span>
                {week.map((d, i) => {
                  const on = getLog(logs, d, "fitness").classes.includes(key);
                  const dayLabel = format(parseISO(d), "EEEE d MMMM");
                  if (d === rest) {
                    return (
                      <span key={d} className="vb-cell vb-cell-rest" style={{ animationDelay: `${CLASSES.findIndex((c) => c.key === key) * 0.35}s` }} aria-label={`${dayLabel}: rest day`} role="img">
                        <Moon size={18} />
                      </span>
                    );
                  }
                  return (
                    <button
                      key={d}
                      type="button"
                      className="vb-cell"
                      aria-pressed={on}
                      aria-label={`${label}, ${dayLabel}`}
                      disabled={d > today}
                      onClick={(e) => toggle(e, d, key, on)}
                    >
                      <AnimatePresence initial={false}>
                        {on && (
                          <motion.span
                            className="vb-stamp"
                            initial={{ scale: 3.2, rotate: -40, opacity: 0 }}
                            animate={{ scale: 1, rotate: (i % 3) * 7 - 7, opacity: 1 }}
                            exit={{ scale: 0, rotate: 60, opacity: 0 }}
                            transition={{ type: "spring", stiffness: 520, damping: 20 }}
                          >
                            <Icon size={22} strokeWidth={2.4} />
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </button>
                  );
                })}
                <span className="vb-row-total" data-done={byClass[key] >= perWeek}>
                  {byClass[key]}/{perWeek}
                </span>
              </div>
            );
          })}

          <div className="vb-row vb-row-rest" role="group" aria-label="Rest day this week">
            <span className="vb-row-name">Rest day</span>
            {week.map((d) => {
              const trained = getLog(logs, d, "fitness").classes.length > 0;
              const on = d === rest;
              const day = format(parseISO(d), "EEEE");
              return (
                <button
                  key={d}
                  type="button"
                  className="vb-rest"
                  aria-pressed={on}
                  aria-label={trained ? `${day}, you trained` : `Rest on ${day}`}
                  disabled={trained && !on}
                  title={trained ? "You trained this day" : on ? "Tap to clear" : `Rest on ${day}`}
                  onClick={() => setRestDay(d, !on)}
                >
                  {on && <motion.span layoutId="vb-rest-pill" className="vb-rest-pill" transition={{ type: "spring", stiffness: 380, damping: 26 }} />}
                  <span>{on ? <Moon size={18} aria-hidden /> : format(parseISO(d), "EEEEE")}</span>
                </button>
              );
            })}
            <span className="vb-row-total" />
          </div>
          <p className="vb-rest-hint">{rest ? `Resting on ${format(parseISO(rest), "EEEE")}. Tap another day to move it, or tap it again to clear it.` : "No rest day yet this week. Tap the day you want off."}</p>
        </div>
      </div>
    </Tile>
  );
}

/** One spine per day of the week, as tall as what was logged. */
function WeekShelf({ label, week, date, values, floor, text }: {
  label: string; week: string[]; date: string; values: number[]; floor: number; text: (n: number) => string;
}) {
  const tallest = Math.max(floor, ...values);
  return (
    <div className="vb-shelf" aria-label={label} role="group">
      {week.map((d, i) => (
        <div key={d} className="vb-slot" data-on={d === date}>
          <div className="vb-spine-box">
            <motion.div
              className="vb-spine"
              data-empty={!values[i]}
              initial={false}
              animate={{ height: `${values[i] ? Math.max(24, (values[i] / tallest) * 100) : 4}%`, rotate: values[i] ? [i % 2 ? 7 : -7, 0] : 0 }}
              transition={{ type: "spring", stiffness: 170, damping: 11 }}
            >
              {values[i] > 0 && <span>{text(values[i])}</span>}
            </motion.div>
          </div>
          <small>{format(parseISO(d), "EEE")}</small>
        </div>
      ))}
    </div>
  );
}

// ─── Udemy: weekly hours ──────────────────────────────────────
export function UdemyTile({ logs, date, today }: TileProps) {
  const patch = useVisionBoard((s) => s.patchLog);
  const week = weekOf(date);
  const minutes = weekUdemy(logs, date);
  const log = getLog(logs, date, "udemy");
  const level = minutes / UDEMY_MINUTES_PER_WEEK;
  const left = week.filter((d) => d >= today).length;
  const need = UDEMY_MINUTES_PER_WEEK - minutes;
  const weeks = weeksHit(logs, "udemy");
  const when = dayName(date, today);
  const goalText = timeText(UDEMY_MINUTES_PER_WEEK);
  const add = (m: number) => patch(date, "udemy", { minutes: Math.min(DAY_MINUTES, log.minutes + m) });

  const pace =
    need <= 0 ? `${goalText} done this week. The rest is extra.`
    : left === 0 ? `That week closed at ${timeText(minutes)}.`
    : left === 1 ? `Last day of the week: ${timeText(need)} to go.`
    : `${timeText(Math.ceil(need / left))} a day until Sunday gets you there.`;

  return (
    <Tile goal="udemy" level={level}>
      <Head title={GOALS.udemy.name} goal={`${goalText} a week`} />
      <div className="vb-big"><Rolling text={timeText(minutes)} /><em>{pct(level)}</em></div>
      <p className="vb-pace">{pace}</p>

      <div className="vb-form">
        <div className="vb-pair">
          <div>
            <NumField label={`Time ${when}`} value={log.minutes / 60} max={24} suffix="hours" onChange={(h) => patch(date, "udemy", { minutes: Math.round(h * 60) })} />
            <div className="vb-chips">
              <Chip label="+15m" color={GOALS.udemy.color} onClick={() => add(15)} />
              <Chip label="+30m" color={GOALS.udemy.color} onClick={() => add(30)} />
              <Chip label="+1h" color={GOALS.udemy.color} onClick={() => add(60)} />
            </div>
          </div>
          <label className="vb-field">
            <span>What I learned {when}</span>
            <textarea rows={4} value={log.note} onChange={(e) => patch(date, "udemy", { note: e.target.value })} placeholder="Course or lesson" />
          </label>
        </div>
      </div>

      <div className="vb-foot">
        <WeekShelf label="Udemy time by day this week" week={week} date={date} values={week.map((d) => getLog(logs, d, "udemy").minutes)} floor={60} text={timeText} />
        <p className="vb-stat"><strong>{weeks}</strong>{weeks === 1 ? "week" : "weeks"} hit in {YEAR}</p>
      </div>
    </Tile>
  );
}

// ─── Books: weekly pages ──────────────────────────────────────
export function BooksTile({ logs, date, today }: TileProps) {
  const patch = useVisionBoard((s) => s.patchLog);
  const week = weekOf(date);
  const pages = weekPages(logs, date);
  const log = getLog(logs, date, "books");
  const level = pages / PAGES_PER_WEEK;
  const left = week.filter((d) => d >= today).length;
  const need = PAGES_PER_WEEK - pages;
  const byDay = week.map((d) => getLog(logs, d, "books").amount);
  const weeks = weeksHit(logs, "books");
  const when = dayName(date, today);
  const add = (n: number) => patch(date, "books", { amount: log.amount + n });

  const pace =
    need <= 0 ? "200 pages done this week."
    : left === 0 ? `That week closed at ${pages} pages.`
    : left === 1 ? `Last day of the week: ${need} pages to go.`
    : `${Math.ceil(need / left)} pages a day until Sunday gets you there.`;

  return (
    <Tile goal="books" level={level} wide>
      <div className="vb-split vb-split-books">
        <div>
          <Head title="Books" goal="200 pages a week" />
          <div className="vb-big"><Rolling text={String(pages)} /><em>pages this week</em></div>
          <p className="vb-pace">{pace}</p>
          <p className="vb-stat"><strong>{weeks}</strong>{weeks === 1 ? "week" : "weeks"} hit in {YEAR}</p>
        </div>

        <WeekShelf label="Pages by day this week" week={week} date={date} values={byDay} floor={60} text={String} />

        <div className="vb-form">
          <NumField label={`Pages read ${when}`} value={log.amount} max={5000} suffix="pages" onChange={(n) => patch(date, "books", { amount: Math.round(n) })} />
          <div className="vb-chips">
            <Chip label="+5" color={GOALS.books.color} onClick={() => add(5)} />
            <Chip label="+10" color={GOALS.books.color} onClick={() => add(10)} />
            <Chip label="+25" color={GOALS.books.color} onClick={() => add(25)} />
          </div>
          <label className="vb-field">
            <span>Reading</span>
            <input value={log.note} onChange={(e) => patch(date, "books", { note: e.target.value })} placeholder="Book title" />
          </label>
        </div>
      </div>
    </Tile>
  );
}
