"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { addDays, format, parseISO, startOfWeek, subDays } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, BarChart2, ChevronLeft, ChevronRight, Download, Lightbulb, Rocket } from "lucide-react";

import { KineticPage, useToday } from "@/components/kinetic/page";
import { CalendarStrip } from "@/components/journal/calendar-strip";
import { DeepWorkSection } from "@/components/journal/deep-work-section";
import { FeelTile } from "@/components/journal/feel-tile";
import { FightCampSection } from "@/components/journal/fight-camp/fight-camp-section";
import { FreeWrite } from "@/components/journal/free-write";
import { HabitsRow } from "@/components/journal/habits-row";
import { HourLogSection } from "@/components/journal/hour-log-section";
import { TodoSection } from "@/components/journal/todo-section";
import { TomorrowFocus } from "@/components/journal/tomorrow-focus";
import { WeeklyScorecard } from "@/components/journal/weekly-scorecard";
import { useJournal } from "@/lib/hooks/use-journal";
import { downloadMarkdown, exportEntryAsMarkdown } from "@/lib/journal-export";
import type { JournalEntryInput } from "@/lib/db/schemas";
import "@/components/journal/journal.css";

type SaveStatus = "idle" | "saving" | "saved" | "failed";
const SAVE_TEXT: Record<SaveStatus, string> = { idle: "", saving: "Saving", saved: "Saved", failed: "Not saved. Check your connection, then edit again to retry." };
const iso = (d: Date) => format(d, "yyyy-MM-dd");
const blank = (date: string): JournalEntryInput => ({ date, mood: undefined, energy: undefined, freeWrite: "", wins: [], ideas: [], tomorrowFocus: "", habits: {} });

const LINKS = [
  { href: "/journal/problems", label: "Problem log", icon: AlertTriangle },
  { href: "/journal/ships", label: "Ship log", icon: Rocket },
  { href: "/journal/ideas", label: "Ideas", icon: Lightbulb },
  { href: "/journal/insights", label: "Insights", icon: BarChart2 },
];

export default function JournalPage() {
  const router = useRouter();
  const today = useToday();
  const date = useSearchParams().get("date") ?? today;
  const day = parseISO(date);

  const { entries, problems, habits, currentEntry, loadEntry, saveEntry, loadEntries, loadProblems } = useJournal();
  const [draft, setDraft] = useState<JournalEntryInput>(() => blank(date));
  const [ready, setReady] = useState<{ date: string; failed?: boolean } | null>(null);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load the entry for this date and hydrate the editable draft exactly ONCE
  // per date, right after the load settles. We deliberately do NOT keep the
  // draft in sync with `currentEntry`: auto-save updates currentEntry, and
  // re-hydrating from it would race with in-progress typing and drop the
  // characters typed during the save's round-trip. Until then the fields are
  // locked, so an unloaded day can't be overwritten with blanks.
  useEffect(() => {
    let cancelled = false;
    loadEntries({ since: iso(subDays(new Date(), 60)) });
    loadProblems({ entryDate: date });
    (async () => {
      try {
        await loadEntry(date);
      } catch (e) {
        console.error("[Journal] load error:", e);
        if (!cancelled) setReady({ date, failed: true });
        return;
      }
      if (cancelled) return; // moved to another date before the load finished
      const entry = useJournal.getState().currentEntry;
      setDraft(entry?.date === date ? {
        date,
        mood: entry.mood,
        energy: entry.energy,
        freeWrite: entry.freeWrite ?? "",
        wins: entry.wins ?? [],
        ideas: entry.ideas ?? [],
        tomorrowFocus: entry.tomorrowFocus ?? "",
        habits: entry.habits ?? {},
      } : blank(date));
      setReady({ date });
    })();
    return () => { cancelled = true; };
  }, [date, loadEntries, loadEntry, loadProblems]);

  const autoSave = useCallback((data: JournalEntryInput) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setStatus("saving");
    saveTimer.current = setTimeout(async () => {
      try {
        await saveEntry(data);
        setStatus("saved");
        setTimeout(() => setStatus((s) => (s === "saved" ? "idle" : s)), 2000);
      } catch (e) {
        console.error("[Journal] save error:", e);
        setStatus("failed");
      }
    }, 600);
  }, [saveEntry]);

  function update(patch: Partial<JournalEntryInput>) {
    const next = { ...draft, ...patch };
    setDraft(next);
    autoSave(next);
  }

  const open = (d: string) => router.push(`/journal?date=${d}`);
  const isToday = date === today;
  const locked = ready?.date !== date || !!ready.failed;
  const weekStart = iso(startOfWeek(day, { weekStartsOn: 1 }));

  return (
    <KineticPage title="Journal">
      <section className="jn-hero" aria-label="Day">
        <div>
          <h1 className="jn-date">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={date} className="jn-weekday" initial={{ y: "60%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-40%", opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 24 }}>
                {format(day, "EEEE")}
              </motion.span>
            </AnimatePresence>
            <span>{format(day, "d MMMM yyyy")}</span>
          </h1>
          <div className="vb-line jn-nav">
            <button type="button" className="vb-round" aria-label="Previous day" onClick={() => open(iso(subDays(day, 1)))}><ChevronLeft size={22} /></button>
            <button type="button" className="vb-btn vb-btn-light" disabled={isToday} onClick={() => open(today)}>Today</button>
            <button type="button" className="vb-round" aria-label="Next day" disabled={date >= today} onClick={() => open(iso(addDays(day, 1)))}><ChevronRight size={22} /></button>
            {currentEntry?.date === date && (
              <button type="button" className="vb-round" aria-label="Download this day as Markdown" title="Download as Markdown"
                onClick={() => downloadMarkdown(`journal-${date}.md`, exportEntryAsMarkdown(currentEntry, problems.filter((p) => p.entryDate === date), habits))}><Download size={19} /></button>
            )}
            <p aria-live="polite">{ready?.date === date && ready.failed ? "This day didn't load. Refresh to try again." : SAVE_TEXT[status]}</p>
          </div>
        </div>
        <CalendarStrip entries={entries} activeDate={date} currentMonth={day} onPick={open} />
      </section>

      <div className="vb-grid">
        <fieldset className="jn-lock" disabled={locked}>
          <FeelTile mood={draft.mood} energy={draft.energy} onMood={(v) => update({ mood: v || undefined })} onEnergy={(v) => update({ energy: v || undefined })} />
        </fieldset>
        <TodoSection entryDate={date} today={today} />
        <DeepWorkSection entryDate={date} />
        <div className="jn-stack">
          <fieldset className="jn-lock" disabled={locked}>
            <HabitsRow habits={habits} checked={draft.habits} onChange={(h) => update({ habits: h })} />
          </fieldset>
          <WeeklyScorecard key={weekStart} weekStart={weekStart} />
        </div>
        <HourLogSection key={date} entryDate={date} today={today} />
        <fieldset className="jn-lock" disabled={locked}>
          <FreeWrite value={draft.freeWrite ?? ""} onChange={(v) => update({ freeWrite: v })} />
        </fieldset>
        <fieldset className="jn-lock" disabled={locked}>
          <TomorrowFocus value={draft.tomorrowFocus ?? ""} onChange={(v) => update({ tomorrowFocus: v })} />
        </fieldset>
      </div>

      <section aria-labelledby="jn-camp-title">
        <h2 id="jn-camp-title" className="vb-h">Fight camp</h2>
        <FightCampSection entryDate={date} today={today} />
      </section>

      <nav className="jn-links" aria-label="More in the journal">
        {LINKS.map(({ href, label, icon: Icon }) => <Link key={href} href={href}><Icon size={20} aria-hidden /> {label}</Link>)}
      </nav>
    </KineticPage>
  );
}
