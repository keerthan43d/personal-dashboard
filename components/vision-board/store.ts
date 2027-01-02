"use client";
/**
 * Local-first store. Every edit lands in localStorage at once and is pushed to
 * Supabase shortly after. Edits that haven't reached Supabase stay in the dirty
 * lists and are retried on the next edit, load or reconnect, so nothing is lost
 * offline or before migration 0017 has been run.
 */
import { create } from "zustand";
import {
  BUSINESS, CLASSES_TO_HIT, FULL_MASK, GOALS, GOAL_ORDER, PAGES_PER_WEEK, UDEMY_MINUTES_PER_WEEK,
  amountText, dayMask, emptyLog, isBusiness, logKey, progress, restDays, timeText, weekOf,
  type GoalKey, type Logs, type SubGoalKey, type SubGoalState, type VisionLog,
} from "@/lib/vision-board";
import {
  VisionBoardError, fetchLogs, fetchSubGoals, saveLogs, saveSubGoals,
} from "@/lib/db/vision-board-repository";
import { emitFx } from "@/components/kinetic/fx";

const STORAGE_KEY = "vision-board-2027";
const PUSH_DELAY = 700;

function hitText(goal: GoalKey) {
  const { name, color } = GOALS[goal];
  const title = isBusiness(goal) ? amountText(goal, BUSINESS[goal].target)
    : goal === "fitness" ? `${CLASSES_TO_HIT} classes`
    : goal === "udemy" ? timeText(UDEMY_MINUTES_PER_WEEK) : `${PAGES_PER_WEEK} pages`;
  return { title, line: `${name}: target hit this ${isBusiness(goal) ? "month" : "week"}`, color };
}

type SubGoals = Partial<Record<SubGoalKey, SubGoalState>>;
type Saved = { logs: Logs; subGoals: SubGoals; dirtyLogs: string[]; dirtySubs: SubGoalKey[] };
export type SyncState = "loading" | "saving" | "synced" | "offline" | "no-table";

type State = Saved & {
  sync: SyncState;
  load: () => Promise<void>;
  patchLog: (date: string, goal: GoalKey, patch: Partial<VisionLog>) => void;
  /** Picks the rest day of that week, or clears it. */
  setRestDay: (date: string, on: boolean) => void;
  patchSubGoal: (key: SubGoalKey, patch: Partial<SubGoalState>) => void;
};

const EMPTY: Saved = { logs: {}, subGoals: {}, dirtyLogs: [], dirtySubs: [] };

function readLocal(): Saved {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") };
  } catch {
    return EMPTY;
  }
}
function writeLocal({ logs, subGoals, dirtyLogs, dirtySubs }: Saved) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ logs, subGoals, dirtyLogs, dirtySubs }));
  } catch (e) {
    console.error("[VisionBoard] could not save on this device:", e);
  }
}
const add = <T,>(list: T[], ...items: T[]) => [...new Set([...list, ...items])];
const failure = (e: unknown): SyncState => {
  console.warn("[VisionBoard] sync failed:", e instanceof Error ? e.message : e);
  return e instanceof VisionBoardError && e.missingTable ? "no-table" : "offline";
};

export const useVisionBoard = create<State>()((set, get) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pushing = false;

  async function push() {
    if (pushing) return;
    const sent = get();
    if (!sent.dirtyLogs.length && !sent.dirtySubs.length) return set({ sync: "synced" });
    pushing = true;
    try {
      await saveLogs(sent.dirtyLogs.map((k) => sent.logs[k]));
      await saveSubGoals(sent.dirtySubs.map((key) => ({ key, state: sent.subGoals[key]! })));
      // Anything edited while the request was in flight stays dirty.
      set((s) => ({
        dirtyLogs: s.dirtyLogs.filter((k) => s.logs[k] !== sent.logs[k]),
        dirtySubs: s.dirtySubs.filter((k) => s.subGoals[k] !== sent.subGoals[k]),
      }));
      writeLocal(get());
      const more = get().dirtyLogs.length + get().dirtySubs.length > 0;
      set({ sync: more ? "saving" : "synced" });
      if (more) schedule();
    } catch (e) {
      set({ sync: failure(e) });
    } finally {
      pushing = false;
    }
  }
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(push, PUSH_DELAY);
  }
  function commit(next: Partial<Saved>) {
    set({ ...next, sync: "saving" });
    writeLocal(get());
    schedule();
  }

  return {
    ...EMPTY,
    sync: "loading",

    load: async () => {
      if (get().sync === "loading") set(readLocal());
      try {
        const [rows, remoteSubs] = await Promise.all([fetchLogs(), fetchSubGoals()]);
        // Supabase wins, except for edits that haven't been pushed yet.
        set((s) => {
          const logs: Logs = Object.fromEntries(rows.map((r) => [logKey(r.date, r.goal), r]));
          s.dirtyLogs.forEach((k) => { logs[k] = s.logs[k]; });
          const subGoals: SubGoals = { ...remoteSubs };
          s.dirtySubs.forEach((k) => { subGoals[k] = s.subGoals[k]; });
          return { logs, subGoals };
        });
        writeLocal(get());
        await push();
      } catch (e) {
        set({ sync: failure(e) });
      }
    },

    patchLog: (date, goal, patch) => {
      const { logs: before, dirtyLogs } = get();
      const k = logKey(date, goal);
      const logs = { ...before, [k]: { ...(before[k] ?? emptyLog(date, goal)), ...patch } };
      commit({ logs, dirtyLogs: add(dirtyLogs, k) });

      const was = progress(before, goal, date);
      const is = progress(logs, goal, date);
      if (was.value < was.target && is.value >= is.target) emitFx("hit", hitText(goal));

      const maskWas = dayMask(before, date, restDays(before));
      const maskIs = dayMask(logs, date, restDays(logs));
      if (maskIs & ~maskWas & (1 << GOAL_ORDER.indexOf(goal))) {
        emitFx("moved", { date, full: maskIs === FULL_MASK });
      }
    },

    setRestDay: (date, on) => {
      const { logs: before, dirtyLogs } = get();
      const logs = { ...before };
      const touched: string[] = [];
      for (const d of weekOf(date)) {
        const k = logKey(d, "fitness");
        const rest = on && d === date;
        if ((logs[k]?.rest ?? false) === rest) continue;
        logs[k] = { ...(logs[k] ?? emptyLog(d, "fitness")), rest };
        touched.push(k);
      }
      if (touched.length) commit({ logs, dirtyLogs: add(dirtyLogs, ...touched) });
    },

    patchSubGoal: (key, patch) => {
      const { subGoals, dirtySubs } = get();
      commit({
        subGoals: { ...subGoals, [key]: { ...(subGoals[key] ?? { stage: 0, month: "" }), ...patch } },
        dirtySubs: add(dirtySubs, key),
      });
    },
  };
});
