"use client";
import { toast } from "sonner";

/** Run a change; say so if it didn't save. */
export async function attempt(action: () => Promise<unknown>, failed = "That wasn't saved. Check your connection and try again."): Promise<boolean> {
  try {
    await action();
    return true;
  } catch (e) {
    console.error("[Save]", e);
    toast.error(failed);
    return false;
  }
}

/** Call one of the app's own routes. Throws with the route's message when it fails. */
export async function api<T>(url: string, body?: unknown, init?: RequestInit): Promise<T> {
  const res = await fetch(url, body === undefined ? init : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), ...init });
  if (res.status === 204) return undefined as T;
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok || !data || data.error) throw new Error(data?.error || "That didn't work. Try again in a moment.");
  return data;
}

export const messageOf = (e: unknown) => (e instanceof Error && e.message ? e.message : "That didn't work. Try again in a moment.");

/** A link typed without https:// still opens. */
export const hrefOf = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);
