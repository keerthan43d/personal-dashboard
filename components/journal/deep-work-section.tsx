"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Pause, Play, Square } from "lucide-react";
import { toast } from "sonner";
import { useDeepWork } from "@/lib/hooks/use-deep-work";
import { burstFrom, emitFx } from "@/components/kinetic/fx";
import { HUES, INK } from "@/components/kinetic/hues";
import { ConfirmDelete, Pills, Rolling, Tile, TileHead } from "@/components/kinetic/parts";

const two = (n: number) => String(n).padStart(2, "0");
function clock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${two(Math.floor(s / 3600))}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`;
}
const span = (min: number) => (min >= 60 ? `${Math.floor(min / 60)}h ${min % 60}m` : `${min}m`);

export function DeepWorkSection({ entryDate }: { entryDate: string }) {
  const { timer, logs, loadLogs, deleteLog, setTimerField, startTimer, pauseTimer, resumeTimer, stopTimer, resetTimer } = useDeepWork();
  const [now, setNow] = useState(() => Date.now());
  const stopping = useRef(false);

  useEffect(() => { loadLogs(entryDate); }, [entryDate, loadLogs]);

  const { running, paused, startedAt, elapsed, mode, pomoDuration } = timer;
  const target = pomoDuration * 60_000;
  const live = elapsed + (running && startedAt ? Math.max(0, now - startedAt) : 0);
  const idle = !running && !paused;

  // Saving takes a moment, so a second stop must not log the session twice.
  async function stop() {
    if (stopping.current) return;
    stopping.current = true;
    try {
      const log = await stopTimer(entryDate);
      if (!log) toast("Under a minute, so nothing was logged.");
    } catch (e) {
      console.error("[DeepWork] stop error:", e);
      toast.error("That session didn't save. Press stop to try again.");
      pauseTimer();
    } finally {
      stopping.current = false;
    }
  }

  const tick = useRef(() => {});
  useEffect(() => {
    tick.current = () => {
      setNow(Date.now());
      if (mode === "pomodoro" && startedAt && elapsed + Date.now() - startedAt >= target && !stopping.current) {
        emitFx("hit", { title: `${pomoDuration} minutes`, line: "Focus block done", color: HUES.sky.color });
        stop();
      }
    };
  });
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => tick.current(), 250);
    return () => clearInterval(id);
  }, [running]);

  const minutes = (cat?: "project" | "client") => logs.reduce((n, l) => n + (!cat || l.category === cat ? l.durationMinutes ?? 0 : 0), 0);
  const total = minutes();
  const mine = minutes("project");

  return (
    <Tile hue={HUES.sky} level={mode === "pomodoro" ? live / target : (live / 3_600_000) % 1} label="Deep work" className="jn-deep">
      <TileHead title="Deep work">{total > 0 && <p><Rolling text={span(total)} /> today</p>}</TileHead>

      <div className="jn-clock" data-state={running ? "running" : paused ? "paused" : "idle"}>
        <Rolling text={clock(mode === "pomodoro" ? target - live : live)} />
        <p>{paused ? "Paused" : running ? (mode === "pomodoro" ? "Left in this block" : "The tile fills once an hour") : mode === "pomodoro" ? `${pomoDuration} minute block` : "Ready when you are"}</p>
      </div>

      <div className="vb-form">
        <div className="vb-chips jn-controls">
          {idle && <button type="button" className="vb-btn" onClick={(e) => { setNow(Date.now()); startTimer(); burstFrom(e.currentTarget, [HUES.sky.color, INK, "#ffffff"], 24, 1.1); }}><Play size={18} /> Start</button>}
          {running && <button type="button" className="vb-btn vb-btn-light" onClick={pauseTimer}><Pause size={18} /> Pause</button>}
          {paused && <button type="button" className="vb-btn vb-btn-light" onClick={() => { setNow(Date.now()); resumeTimer(); }}><Play size={18} /> Resume</button>}
          {!idle && <button type="button" className="vb-btn" onClick={stop}><Square size={16} /> Stop and log</button>}
          {paused && <button type="button" className="vb-btn vb-btn-quiet" onClick={resetTimer}>Discard</button>}
        </div>
        <label className="vb-field">
          <span>Working on</span>
          <input value={timer.description} onChange={(e) => setTimerField("description", e.target.value)} autoComplete="off" />
        </label>
        <div className="jn-modes">
          <Pills ink label="For" value={timer.category} onChange={(v) => setTimerField("category", v)}
            options={[{ value: "project", label: "My project" }, { value: "client", label: "Client work" }]} />
          <Pills ink label="Timer" value={mode} disabled={!idle} onChange={(v) => setTimerField("mode", v)}
            options={[{ value: "stopwatch", label: "Stopwatch" }, { value: "pomodoro", label: "Pomodoro" }]} />
          {mode === "pomodoro" && (
            <Pills ink label="Block length" value={String(pomoDuration)} disabled={!idle} onChange={(v) => setTimerField("pomoDuration", Number(v))}
              options={["25", "50", "90"].map((v) => ({ value: v, label: `${v} min` }))} />
          )}
        </div>
      </div>

      {logs.length > 0 && (
        <div className="jn-sessions">
          <div className="jn-split" aria-hidden><motion.i initial={false} animate={{ width: `${total ? (mine / total) * 100 : 50}%` }} /></div>
          <p className="jn-split-names"><span>My project {span(mine)}</span><span>Client work {span(total - mine)}</span></p>
          <ul>
            <AnimatePresence initial={false}>
              {logs.map((l) => (
                <motion.li key={l.id} initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 60 }}>
                  <b>{l.durationMinutes ? span(l.durationMinutes) : "0m"}</b>
                  <span>{l.description || (l.category === "project" ? "My project" : "Client work")}<small>{l.startTime} to {l.endTime}, {l.category === "project" ? "my project" : "client work"}</small></span>
                  <ConfirmDelete label="Delete session" onConfirm={() => deleteLog(l.id)} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      )}
    </Tile>
  );
}
