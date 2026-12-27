"use client";
import { toast } from "sonner";
/** Run a change; say so if it didn't save. */
export async function attempt(action: () => Promise<unknown>): Promise<boolean> {
  try {
    await action();
    return true;
  } catch (e) {
    console.error("[Media]", e);
    toast.error("That wasn't saved. Check your connection and try again.");
    return false;
  }
}
