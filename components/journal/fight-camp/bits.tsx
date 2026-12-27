"use client";
import { motion } from "framer-motion";

/** Runs a save, says so if it fails, and reports whether it worked. */
export type Run = (action: () => Promise<unknown>) => Promise<boolean>;

/** Tap 1 to `max`; tapping the current step clears it. */
export function Scale({ label, value, max, onChange }: { label: string; value: number | null; max: number; onChange: (v: number | null) => void }) {
  return (
    <div className="vb-field" role="group" aria-label={label}>
      <span>{label}{value ? `, ${value} of ${max}` : ""}</span>
      <div className="fc-scale">
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <button key={n} type="button" aria-pressed={value === n} aria-label={`${label} ${n} of ${max}`} data-in={(value ?? 0) >= n} onClick={() => onChange(value === n ? null : n)}>{n}</button>
        ))}
      </div>
    </div>
  );
}

/** Thick bar with its name inside. `value` runs 0 to 1. */
export function Bar({ value, children, right }: { value: number; children?: React.ReactNode; right: React.ReactNode }) {
  return (
    <div className="fc-bar">
      <div><motion.i initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} transition={{ type: "spring", stiffness: 70, damping: 12 }} />{children && <span data-over={value >= 0.4}>{children}</span>}</div>
      <b>{right}</b>
    </div>
  );
}
