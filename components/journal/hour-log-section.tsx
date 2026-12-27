"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { getHourLog, saveHourLog, type HourNotes } from "@/lib/db/hour-log-repository";
import { HUES } from "@/components/kinetic/hues";
import { Rolling, Tile, TileHead } from "@/components/kinetic/parts";

// Rigid schedule: 9 AM to 7 PM as ten one-hour blocks (start hours, 24h).
const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18] as const;
const h12 = (h: number) => h % 12 || 12;

/** Auto-growing textarea so the full note is always visible. */
function HourInput({ value, label, onChange, disabled }: { value: string; label: string; onChange: (v: string) => void; disabled: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea ref={ref} value={value} aria-label={label} onChange={(e) => onChange(e.target.value)} disabled={disabled} rows={1} autoComplete="off" data-1p-ignore />
  );
}

interface Props {
  /** The day being viewed (yyyy-MM-dd). */
  entryDate: string;
  /** The real current date (yyyy-MM-dd): used to mark the live hour. */
  today: string;
}

/** Render with `key={entryDate}`: each day gets its own log and its own pending save. */
export function HourLogSection({ entryDate, today }: Props) {
  const [notes, setNotes] = useState<HourNotes>({});
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const latest = useRef<HourNotes>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(async () => {
    if (!timer.current) return;
    clearTimeout(timer.current);
    timer.current = null;
    try {
      await saveHourLog(entryDate, latest.current);
    } catch (e) {
      console.error("[HourLog] save error:", e);
    } finally {
      setSaving(false);
    }
  }, [entryDate]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await getHourLog(entryDate);
        if (cancelled) return;
        setNotes(data);
        latest.current = data;
      } catch (e) {
        console.error("[HourLog] load error, migration 0012 may not have run yet:", e);
      } finally {
        if (!cancelled) setLoaded(true);
      }
    })();
    // Leaving the day saves whatever is still waiting instead of dropping it.
    return () => { cancelled = true; flush(); };
  }, [entryDate, flush]);

  function onChange(hour: number, value: string) {
    const next = { ...latest.current };
    if (value) next[hour] = value;
    else delete next[hour];
    latest.current = next;
    setNotes(next);
    setSaving(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, 700);
  }

  const nowHour = entryDate === today ? new Date().getHours() : -1;
  const filled = HOURS.filter((h) => notes[h]?.trim()).length;

  return (
    <Tile hue={HUES.coral} level={filled / HOURS.length} wide label="Hour by hour">
      <TileHead title="Hour by hour"><p aria-live="polite">{saving ? "Saving" : <><Rolling text={`${filled}/10`} /> hours filled</>}</p></TileHead>
      <div className="jn-hours">
        {HOURS.map((h) => (
          <label key={h} className="jn-hour" data-now={nowHour === h} data-on={!!notes[h]?.trim()}>
            <span aria-hidden><b>{h12(h)}</b>{h < 12 ? "am" : "pm"}</span>
            <HourInput value={notes[h] ?? ""} label={`${h12(h)} to ${h12(h + 1)} ${h + 1 < 12 ? "am" : "pm"}`} onChange={(v) => onChange(h, v)} disabled={!loaded} />
          </label>
        ))}
      </div>
    </Tile>
  );
}
