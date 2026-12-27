"use client";
/** Shared pieces of the kinetic look: rolling digits, liquid tiles, chips and pills. */
import { useEffect, useId, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { motion, useReducedMotion, useSpring, useTransform, useVelocity } from "framer-motion";
import { burstFrom } from "./fx";
import type { Hue } from "./hues";

/** Number whose digits roll like an odometer. */
export function Rolling({ text }: { text: string }) {
  const chars = [...text];
  return (
    <span className="vb-roll" role="text" aria-label={text}>
      {chars.map((c, i) => {
        const place = chars.length - i; // keyed from the right so units stay units
        if (!/\d/.test(c)) return <span key={`s${place}`} aria-hidden>{c}</span>;
        return (
          <span key={`d${place}`} className="vb-digit" aria-hidden>
            <span style={{ transform: `translateY(${-Number(c) * 10}%)`, transitionDelay: `${place * 35}ms` }}>
              {"0123456789".split("").map((n) => <span key={n}>{n}</span>)}
            </span>
          </span>
        );
      })}
    </span>
  );
}

const WAVE = "M0 24 Q75 0 150 24 T300 24 T450 24 T600 24 T750 24 T900 24 T1050 24 T1200 24 V48 H0Z";

/** Liquid that fills a tile to `level` (0..1). The surface gets choppy while it moves. */
export function Liquid({ level, color }: { level: number; color: string }) {
  const reduced = useReducedMotion();
  const spring = useSpring(0, { stiffness: 45, damping: 9, mass: 1.1 });
  const target = Math.max(0, Math.min(1.08, level));
  useEffect(() => {
    if (reduced) spring.jump(target);
    else spring.set(target);
  }, [spring, target, reduced]);
  // An empty tile hides the wave crest below its bottom edge.
  const y = useTransform(spring, (v) => `calc(${(1 - v) * 100}% + ${v <= 0.004 ? 48 : 0}px)`);
  const chop = useTransform(useVelocity(spring), (v) => 1 + Math.min(2.4, Math.abs(v) * 3));
  return (
    <motion.div className="vb-liquid" style={{ y, color }} aria-hidden>
      <motion.div className="vb-crest" style={{ scaleY: chop }}>
        <svg className="vb-wave vb-wave-back" viewBox="0 0 1200 48" preserveAspectRatio="none"><path d={WAVE} /></svg>
        <svg className="vb-wave" viewBox="0 0 1200 48" preserveAspectRatio="none"><path d={WAVE} /></svg>
      </motion.div>
      <div className="vb-body">
        {[12, 27, 45, 63, 78, 91].map((left, i) => (
          <i key={left} className="vb-bubble" style={{ left: `${left}%`, animationDelay: `${i * -1.7}s`, animationDuration: `${6 + (i % 3) * 2}s` }} />
        ))}
      </div>
    </motion.div>
  );
}

/** A pale vessel that fills with its colour as `level` goes from 0 to 1. */
export function Tile({ hue, level, wide, label, className = "", children }: {
  hue: Hue; level: number; wide?: boolean; label: string; className?: string; children: React.ReactNode;
}) {
  return (
    <section className={`vb-tile${wide ? " vb-wide" : ""} ${className}`} style={{ background: hue.pale }} aria-label={label}>
      <Liquid level={level} color={hue.color} />
      <div className="vb-tile-in">{children}</div>
    </section>
  );
}

export function TileHead({ title, children }: { title: string; children?: React.ReactNode }) {
  return <header className="vb-head"><h2>{title}</h2>{children}</header>;
}

/** Number input that formats when idle and stays raw while typing. */
export function NumField({ label, value, onChange, prefix, suffix, max }: {
  label: string; value: number; onChange: (n: number) => void; prefix?: string; suffix?: string; max: number;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const idle = value ? value.toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "";
  // Show what is being typed only while it still matches the value; a chip or a reset wins.
  const typing = draft !== null && Math.abs(Math.min(max, Number(draft) || 0) - value) < 0.006;
  return (
    <div className="vb-field">
      <label htmlFor={id}>{label}</label>
      <div className="vb-num">
        {prefix && <span aria-hidden>{prefix}</span>}
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          value={typing ? draft : idle}
          onFocus={(e) => { setDraft(value ? String(Math.round(value * 100) / 100) : ""); const el = e.currentTarget; requestAnimationFrame(() => el.select()); }}
          onBlur={() => setDraft(null)}
          onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
          onChange={(e) => {
            const raw = e.target.value.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1");
            setDraft(raw);
            onChange(Math.min(max, Number(raw) || 0));
          }}
        />
        {suffix && <span aria-hidden>{suffix}</span>}
      </div>
    </div>
  );
}

/** Quick-add button; the label floats off as it lands. */
export function Chip({ label, color, onClick }: { label: string; color: string; onClick: () => void }) {
  const [floats, setFloats] = useState<number[]>([]);
  return (
    <button
      type="button"
      className="vb-chip"
      onClick={(e) => {
        onClick();
        burstFrom(e.currentTarget, ["#16121F", color, "#ffffff"], 8, 0.6);
        setFloats((f) => [...f, (f.at(-1) ?? 0) + 1]);
      }}
    >
      {label}
      {floats.map((id) => (
        <motion.span
          key={id}
          className="vb-float"
          aria-hidden
          initial={{ y: 0, opacity: 1, scale: 1 }}
          animate={{ y: -54, opacity: 0, scale: 1.5 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          onAnimationComplete={() => setFloats((f) => f.filter((x) => x !== id))}
        >
          {label}
        </motion.span>
      ))}
    </button>
  );
}

/** Pick one of a few, with a pill that slides to the choice. */
export function Pills<T extends string>({ label, value, options, onChange, color, ink, disabled }: {
  label: string;
  value: T;
  options: readonly { value: T; label: string; count?: number; icon?: React.ReactNode }[];
  onChange: (v: T) => void;
  /** Pill colour on black. Ignored with `ink`, the version for pale tiles. */
  color?: string;
  ink?: boolean;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className={`vb-tabs${ink ? " vb-tabs-ink" : ""}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} disabled={disabled} onClick={() => onChange(o.value)}>
          {o.value === value && (
            <motion.span layoutId={id} className="vb-tab-pill" style={ink ? undefined : { background: color ?? "#fff" }} transition={{ type: "spring", stiffness: 400, damping: 30 }} />
          )}
          <span>{o.icon}{o.label}{o.count !== undefined && <small>{o.count}</small>}</span>
        </button>
      ))}
    </div>
  );
}

/** Bin button that asks once before it acts. */
export function ConfirmDelete({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      className="vb-bin"
      data-armed={armed}
      aria-label={armed ? `Really ${label.charAt(0).toLowerCase()}${label.slice(1)}?` : label}
      title={label}
      onClick={() => {
        clearTimeout(timer.current);
        if (armed) { setArmed(false); onConfirm(); return; }
        setArmed(true);
        timer.current = setTimeout(() => setArmed(false), 3000);
      }}
    >
      <Trash2 size={16} aria-hidden />
      {armed && <span>Delete?</span>}
    </button>
  );
}

/** Round tick that slams in when done. */
export function Tick({ done, label, onClick, disabled }: { done: boolean; label: string; onClick: (e: React.MouseEvent) => void; disabled?: boolean }) {
  return (
    <button type="button" className="vb-tick" role="checkbox" aria-checked={done} aria-label={label} disabled={disabled} onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden><path d="M5 12.5l4.6 4.6L19 7.4" pathLength={1} /></svg>
    </button>
  );
}
