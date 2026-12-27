"use client";
/** The models saved for the LLM Arena, kept in this browser. */
import { useSyncExternalStore } from "react";

export type ArenaModel = { id: string; name: string };

const KEY = "cc_arena_models";
const DEFAULTS: ArenaModel[] = [{ id: "poolside/laguna-xs-2.1:free", name: "Poolside: Laguna XS 2.1 (free)" }];

let cached: ArenaModel[] | null = null;
const listeners = new Set<() => void>();

function read(): ArenaModel[] {
  if (cached) return cached;
  cached = DEFAULTS;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as ArenaModel[] | null;
    if (Array.isArray(saved) && saved.length) cached = saved;
  } catch { /* unreadable list: fall back to the default */ }
  return cached;
}

export function saveModels(models: ArenaModel[]) {
  cached = models;
  try { localStorage.setItem(KEY, JSON.stringify(models)); } catch { /* storage full or blocked: keep it for this visit */ }
  listeners.forEach((l) => l());
}

export const useModels = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, read, () => DEFAULTS);
