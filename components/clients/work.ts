"use client";
/** Shared rules and actions for client work. */
import { differenceInCalendarDays, parseISO } from "date-fns";
import { toast } from "sonner";
import { HUES, type Hue } from "@/components/kinetic/hues";
import { emitFx } from "@/components/kinetic/fx";
import { useClients } from "@/lib/hooks/use-clients";
import { formatMoney } from "@/lib/utils/format";
import type { Client, Project, Task } from "@/lib/db/schemas";

const PALETTE = [HUES.marigold, HUES.sky, HUES.pink, HUES.green, HUES.violet, HUES.coral];
/** A client keeps the same colour wherever they show up. */
export const hueOf = (id: string): Hue => PALETTE[[...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % PALETTE.length];

export const isOpen = (p: Project) => p.status !== "done";
/** Clients stay on the list however many jobs they have. Only archiving takes one off it. */
export const isHere = (c: Client) => c.status !== "archived";
/** How far along a set of jobs is, by the steps ticked off. */
export function progressOf(jobs: Project[], tasks: Task[]): number {
  const steps = tasks.filter((t) => jobs.some((p) => p.id === t.projectId));
  return steps.length ? steps.filter((t) => t.done).length / steps.length : 0;
}
export const PAY_LABEL: Record<Project["paymentStatus"], string> = { unpaid: "not paid", partial: "partly paid", paid: "paid" };

export function dueText(deadline: string, today: string): { text: string; late: boolean } {
  const days = differenceInCalendarDays(parseISO(deadline), parseISO(today));
  if (days < 0) return { text: days === -1 ? "1 day late" : `${-days} days late`, late: true };
  return { text: days === 0 ? "Due today" : days === 1 ? "Due tomorrow" : `Due in ${days} days`, late: false };
}

/** Total of work that isn't fully paid, kept apart per currency. */
export function toCollect(projects: Project[], clients: Client[]): string {
  const sums = new Map<string, number>();
  for (const p of projects) {
    if (p.paymentStatus === "paid" || !p.paymentAmount) continue;
    const currency = clients.find((c) => c.id === p.clientId)?.currency || "INR";
    sums.set(currency, (sums.get(currency) ?? 0) + p.paymentAmount);
  }
  return [...sums].map(([currency, n]) => formatMoney(n, currency)).join(" and ");
}

const FAILED = "That wasn't saved. Check your connection and try again.";
/** Run a change; say so if it didn't save. */
export async function attempt(action: () => Promise<unknown>): Promise<boolean> {
  try {
    await action();
    return true;
  } catch (e) {
    console.error("[Clients]", e);
    toast.error(FAILED);
    return false;
  }
}

function offerUndo(message: string, undo: () => Promise<void>) {
  toast.success(message, { duration: 8000, action: { label: "Undo", onClick: () => void attempt(undo) } });
}
const celebrate = (c: Client) => emitFx("hit", { title: "Done", line: `Every job for ${c.name} is closed`, color: hueOf(c.id).color });

/** Close one job. The client stays; closing their last open job gets the big finish. */
export function closeWork(project: Project, client: Client) {
  return attempt(async () => {
    const { last, undo } = await useClients.getState().finishProject(project.id);
    if (last) celebrate(client);
    offerUndo(`${project.title} closed`, undo);
  });
}
export function closeAllWork(client: Client) {
  return attempt(async () => {
    const { undo } = await useClients.getState().finishAll(client.id);
    celebrate(client);
    offerUndo(`Every job for ${client.name} is closed`, undo);
  });
}
export function archiveClient(client: Client) {
  return attempt(async () => {
    const { editClient } = useClients.getState();
    await editClient(client.id, { status: "archived" });
    offerUndo(`${client.name} archived`, () => editClient(client.id, { status: "active" }));
  });
}
