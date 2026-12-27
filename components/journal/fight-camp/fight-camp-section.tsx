"use client";
/** Fight Camp: training, food and weight for the journal's day, rolled up into one camp. */
import { useCallback, useEffect, useRef, useState } from "react";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { toast } from "sonner";
import {
  addFoodEntry, createExercise, createMeal, deleteFoodEntry, deleteSession, getActiveCamp, getCheckin, getSettings, listCheckins,
  listExercises, listFoodLog, listFoods, listFoodSince, listMeals, listSessions, saveCheckin, saveSession, saveSettings, startCamp, updateCamp,
  type Camp, type Checkin, type Exercise, type Food, type FoodEntry, type FoodEntryInput, type FoodSlot, type Meal, type MealItem, type Session, type SessionInput, type SessionKind, type Settings,
} from "@/lib/db/fight-camp-repository";
import { computeGame, daySummary, type DaySummary, type Game, type GameInput } from "@/lib/fight-camp-game";
import { emitFx } from "@/components/kinetic/fx";
import { HUES } from "@/components/kinetic/hues";
import type { Run } from "./bits";
import { CampFooter } from "./camp-footer";
import { CampHero } from "./camp-hero";
import { CheckinTile } from "./checkin-block";
import { WeightTile } from "./cut-chart";
import { AchievementsTile, FighterTile, TechniqueTile, XpTile } from "./game-blocks";
import { GymTile } from "./gym-logger";
import { MmaTile } from "./mma-logger";
import { FoodTile } from "./nutrition-block";
import { StartCamp } from "./start-camp";
import "./fight-camp.css";

type Data = { camp: Camp | null; settings: Settings; exercises: Exercise[]; foods: Food[]; meals: Meal[]; sessions: Session[]; checkins: Checkin[]; food: FoodEntry[] };

async function loadData(): Promise<Data> {
  const [camp, settings, exercises, foods, meals] = await Promise.all([getActiveCamp(), getSettings(), listExercises(), listFoods(), listMeals()]);
  const [sessions, checkins, food] = camp ? await Promise.all([listSessions(camp.id), listCheckins(), listFoodSince(camp.startDate)]) : [[], [], []];
  return { camp, settings, exercises, foods, meals, sessions, checkins, food };
}

export function FightCampSection({ entryDate, today }: { entryDate: string; today: string }) {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  // One day's food and check-in, with its date so another day's numbers never show or save here.
  const [day, setDay] = useState<{ date: string; food: FoodEntry[]; checkin: Checkin | null } | null>(null);
  const [dayFailed, setDayFailed] = useState<string | null>(null);

  const load = useCallback(() => loadData().then(
    (d) => { setData(d); setFailed(false); },
    (e) => { console.error("[FightCamp] load error:", e); setFailed(true); },
  ), []);
  useEffect(() => { void load(); }, [load]);

  const campId = data?.camp?.id;
  useEffect(() => {
    if (!campId) return;
    let live = true;
    Promise.all([listFoodLog(entryDate), getCheckin(entryDate)]).then(
      ([food, checkin]) => { if (live) { setDay({ date: entryDate, food, checkin }); setDayFailed(null); } },
      (e) => { console.error("[FightCamp] day load error:", e); if (live) setDayFailed(entryDate); },
    );
    return () => { live = false; };
  }, [entryDate, campId]);

  const run: Run = async (action) => {
    setBusy(true);
    try { await action(); return true; } catch (e) {
      console.error("[FightCamp]", e);
      toast.error("That didn't work. Check your connection and try again.");
      return false;
    } finally { setBusy(false); }
  };
  const patch = (change: (d: Data) => Partial<Data>) => setData((d) => d && { ...d, ...change(d) });
  const patchDay = (date: string, change: (d: NonNullable<typeof day>) => Partial<NonNullable<typeof day>>) => setDay((d) => (d?.date === date ? { ...d, ...change(d) } : d));

  if (!data) {
    return failed
      ? <div><p className="vb-empty">Fight camp didn&apos;t load. Check your connection. If this is a new setup, run 0015_fight_camp.sql in Supabase first.</p><button type="button" className="vb-btn vb-btn-light" style={{ marginTop: 14 }} onClick={load}>Try again</button></div>
      : <div className="jn-wait" aria-label="Loading fight camp" />;
  }
  const { camp, settings, sessions, checkins } = data;
  if (!camp) {
    return <StartCamp today={today} onStart={(input) => run(async () => { await startCamp(input); setData(await loadData()); })} />;
  }

  const addFood = async (e: FoodEntryInput) => {
    const row = await addFoodEntry(e);
    patch((d) => ({ food: [...d.food, row] }));
    patchDay(e.date, (d) => ({ food: [...d.food, row] }));
  };
  const saveOne = (s: SessionInput) => run(async () => {
    const saved = await saveSession(s);
    patch((d) => ({ sessions: [...d.sessions.filter((x) => !(x.date === saved.date && x.kind === saved.kind)), saved] }));
  });
  const removeOne = (kind: SessionKind) => void run(async () => {
    await deleteSession(entryDate, kind);
    patch((d) => ({ sessions: d.sessions.filter((x) => !(x.date === entryDate && x.kind === kind)) }));
  });
  async function newExercise(name: string) {
    let made: Exercise | null = null;
    await run(async () => {
      const ex = await createExercise(name, null);
      made = ex;
      patch((d) => ({ exercises: [...d.exercises, ex].sort((a, b) => a.name.localeCompare(b.name)) }));
    });
    return made as Exercise | null;
  }

  const foodByDate = new Map<string, { kcal: number; protein: number }>();
  for (const f of data.food) {
    const sum = foodByDate.get(f.date) ?? { kcal: 0, protein: 0 };
    foodByDate.set(f.date, { kcal: sum.kcal + f.kcal, protein: sum.protein + f.protein });
  }
  const weights = checkins.filter((c) => c.weight != null).map((c) => ({ date: c.date, weight: Number(c.weight) }));
  const input: GameInput = { camp, sessions, foodByDate, weighIns: new Set(weights.map((w) => w.date)), weights, proteinTarget: settings.proteinTarget, kcalTarget: settings.kcalTarget, today };
  const game = computeGame(input);
  const summary = daySummary(input, entryDate);
  const find = (kind: SessionKind) => sessions.find((s) => s.date === entryDate && s.kind === kind) ?? null;
  const campDay = differenceInCalendarDays(parseISO(entryDate), parseISO(camp.startDate)) + 1;
  const ready = day?.date === entryDate ? day : null;

  return (
    <div className="fc">
      <Cheers game={game} summary={summary} date={entryDate} />
      <div className="vb-grid">
        <CampHero camp={camp} game={game} sessions={sessions} today={today} viewed={entryDate} />
        <header className="vb-wide fc-day-head">
          <h3>{format(parseISO(entryDate), "EEEE d MMMM")}{campDay >= 1 && campDay <= camp.lengthDays && <small>Day {campDay}</small>}</h3>
          <p>{summary.flawless ? "Flawless day." : summary.result === "win" ? "Day won." : summary.result === "draw" ? "Halfway there. A win takes training and your food targets." : "Train and hit your food targets to win this day."}</p>
        </header>
        <MmaTile key={`m${entryDate}`} date={entryDate} campId={camp.id} session={find("mma")} onSave={saveOne} onDelete={() => removeOne("mma")} />
        <GymTile key={`g${entryDate}`} date={entryDate} campId={camp.id} session={find("gym")} allSessions={sessions} exercises={data.exercises} onSave={saveOne} onDelete={() => removeOne("gym")} onCreateExercise={newExercise} />
        {ready ? (
          <FoodTile key={`f${entryDate}`} date={entryDate} foods={data.foods} meals={data.meals} entries={ready.food} settings={settings} busy={busy}
            onAdd={(e) => run(() => addFood(e))}
            onDelete={(id) => void run(async () => { await deleteFoodEntry(id); patch((d) => ({ food: d.food.filter((x) => x.id !== id) })); patchDay(entryDate, (d) => ({ food: d.food.filter((x) => x.id !== id) })); })}
            onLogMeal={(m: Meal) => run(async () => {
              for (const [i, it] of m.items.entries()) await addFood({ date: entryDate, slot: m.slot ?? "meal", label: it.name, kcal: it.kcal, protein: it.protein, carbs: it.carbs, fat: it.fat, sort: ready.food.length + i });
            })}
            onCreateMeal={(name: string, items: MealItem[], slot: FoodSlot) => run(async () => { const m = await createMeal({ name, slot, items }); patch((d) => ({ meals: [...d.meals, m] })); })} />
        ) : dayFailed === entryDate ? <p className="vb-empty">This day&apos;s food and check-in didn&apos;t load. Check your connection and refresh.</p> : <div className="jn-wait" />}
        <div className="jn-stack">
          {ready && (
            <CheckinTile key={`c${entryDate}`} date={entryDate} checkin={ready.checkin} prevWeight={weights.filter((w) => w.date < entryDate).at(-1)?.weight ?? null} unit={settings.weightUnit} busy={busy}
              onSave={(c) => run(async () => {
                await saveCheckin(c);
                patchDay(c.date, () => ({ checkin: c }));
                patch((d) => ({ checkins: [...d.checkins.filter((x) => x.date !== c.date), c].sort((a, b) => a.date.localeCompare(b.date)) }));
              })} />
          )}
          <XpTile day={summary} />
        </div>
        <WeightTile camp={camp} weights={weights} unit={settings.weightUnit} trend={game.trendWeight} progress={game.progressPct} onPace={game.onPace} />
        <FighterTile game={game} />
        <TechniqueTile cards={game.tech.cards} conquered={game.tech.conquered} />
        <AchievementsTile list={game.ach.list} earned={game.ach.earned} />
      </div>
      <CampFooter camp={camp} settings={settings} run={run}
        onSaveSettings={(s) => run(async () => { await saveSettings(s); patch(() => ({ settings: s })); })}
        onEnd={() => run(async () => { await updateCamp(camp.id, { status: "done" }); setData(await loadData()); })} />
    </div>
  );
}

/** Stops the show when something you just logged wins the day, a level or the week. */
function Cheers({ game, summary, date }: { game: Game; summary: DaySummary; date: string }) {
  const down = game.boss.defeated, boss = game.boss.name, level = game.level.level, won = summary.result === "win";
  const prev = useRef({ down, boss, level, won, date });
  useEffect(() => {
    const p = prev.current;
    prev.current = { down, boss, level, won, date };
    if (p.boss === boss && down && !p.down) emitFx("hit", { title: "Knockout", line: `${boss} is down for the week`, color: HUES.marigold.color });
    else if (level > p.level) emitFx("hit", { title: `Level ${level}`, line: "Your training is adding up", color: HUES.violet.color });
    else if (p.date === date && won && !p.won) emitFx("hit", { title: "Day won", line: "Trained and fed", color: HUES.green.color });
  }, [down, boss, level, won, date]);
  return null;
}
