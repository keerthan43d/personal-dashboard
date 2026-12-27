"use client";
/** Vision Board 2027: Supabase repository (migration 0017). */
import type { GoalKey, SubGoalKey, SubGoalState, VisionLog } from "@/lib/vision-board";
import { getSupabase } from "./supabase-client";

const PAGE = 1000; // PostgREST caps a response at 1000 rows; a full year is ~2190.

export class VisionBoardError extends Error {
  constructor(message: string, readonly missingTable: boolean) {
    super(message);
  }
}
function check(error: { message: string; code?: string } | null) {
  // PGRST205 / 42P01: table not there yet. 42501: there, but blocked by RLS.
  if (error) throw new VisionBoardError(error.message, ["PGRST205", "42P01", "42501"].includes(error.code ?? ""));
}

type LogRow = {
  log_date: string; goal: string; amount: number | string; minutes: number;
  note: string; classes: VisionLog["classes"]; rest: boolean;
};

export async function fetchLogs(): Promise<VisionLog[]> {
  const out: VisionLog[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await getSupabase()
      .from("vision_logs")
      .select("log_date, goal, amount, minutes, note, classes, rest")
      .order("log_date")
      .order("goal")
      .range(from, from + PAGE - 1);
    check(error);
    const rows = (data ?? []) as LogRow[];
    out.push(...rows.map((r) => ({
      date: r.log_date, goal: r.goal as GoalKey, amount: Number(r.amount), minutes: r.minutes,
      note: r.note, classes: r.classes, rest: r.rest,
    })));
    if (rows.length < PAGE) return out;
  }
}

export async function saveLogs(logs: VisionLog[]): Promise<void> {
  if (!logs.length) return;
  const updated_at = new Date().toISOString();
  const { error } = await getSupabase().from("vision_logs").upsert(
    logs.map(({ date, ...rest }) => ({ log_date: date, ...rest, updated_at })),
    { onConflict: "log_date,goal" },
  );
  check(error);
}

export async function fetchSubGoals(): Promise<Partial<Record<SubGoalKey, SubGoalState>>> {
  const { data, error } = await getSupabase().from("vision_subgoals").select("key, stage, target_month");
  check(error);
  return Object.fromEntries((data ?? []).map((r) => [r.key, { stage: r.stage, month: r.target_month }]));
}

export async function saveSubGoals(rows: { key: SubGoalKey; state: SubGoalState }[]): Promise<void> {
  if (!rows.length) return;
  const updated_at = new Date().toISOString();
  const { error } = await getSupabase().from("vision_subgoals").upsert(
    rows.map(({ key, state }) => ({ key, stage: state.stage, target_month: state.month, updated_at })),
    { onConflict: "key" },
  );
  check(error);
}
