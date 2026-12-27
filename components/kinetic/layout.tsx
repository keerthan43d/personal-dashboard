"use client";
/** Page furniture shared by the kinetic tabs: hero, loading state, back link, chips and tags. */
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, X } from "lucide-react";
import { HUES, type Hue } from "./hues";
import { Sheet } from "./sheet";
import "./pages.css";

export type LoadState = "loading" | "ready" | "failed";

/** The one huge line at the top of a tab. */
export function Hero({ children, sub, actions }: { children: React.ReactNode; sub?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <section className="kx-hero">
      <div>
        <h1>{children}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {actions && <div className="kx-go">{actions}</div>}
    </section>
  );
}

/** What shows until the data is there. `what` reads like "your clients". */
export function Loading({ state, what, onRetry, hint }: { state: LoadState; what: string; onRetry: () => void; hint?: string }) {
  if (state === "ready") return null;
  return (
    <div className="vb-empty" role="status">
      {state === "loading" ? <p className="kx-wait">Getting {what}<Dots /></p> : (
        <>
          <p>{what.charAt(0).toUpperCase() + what.slice(1)} didn&apos;t load. Check your connection.</p>
          {hint && <p>{hint}</p>}
          <button type="button" className="vb-btn vb-btn-light" onClick={onRetry}>Try again</button>
        </>
      )}
    </div>
  );
}

/** Three hopping dots for anything that takes a while. */
export function Dots() {
  return <span className="kx-dots" aria-hidden><i /><i /><i /></span>;
}

export function Back({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="kx-back"><ArrowLeft size={18} aria-hidden /> {children}</Link>;
}

/** Toggles for filtering by tag. */
export function Chips<T extends string>({ label, options, on, onToggle }: {
  label: string; options: readonly { value: T; label: string; color?: string }[]; on: (v: T) => boolean; onToggle: (v: T) => void;
}) {
  return (
    <div className="kx-chips" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={on(o.value)} onClick={() => onToggle(o.value)}>
          {o.color && <i style={{ background: o.color }} aria-hidden />}{o.label}
        </button>
      ))}
    </div>
  );
}

/** Tags inside a sheet: type and press Enter, or tap a suggestion. */
export function TagField({ label = "Tags", tags, onChange, suggestions = [], clean = (t) => t.trim().toLowerCase() }: {
  label?: string; tags: string[]; onChange: (t: string[]) => void; suggestions?: string[]; clean?: (raw: string) => string;
}) {
  const [draft, setDraft] = useState("");
  const add = (raw: string) => {
    const t = clean(raw);
    if (t && !tags.includes(t)) onChange([...tags, t]);
    setDraft("");
  };
  const unused = suggestions.filter((s) => !tags.includes(s)).slice(0, 8);
  return (
    <div className="vb-field" data-full>
      <label>
        <span>{label}</span>
        <input className="kx-tag-input" value={draft} placeholder="Type a tag and press Enter" autoComplete="off" onChange={(e) => setDraft(e.target.value)} onBlur={() => add(draft)}
          onKeyDown={(e) => {
            if ((e.key === "Enter" && draft.trim()) || e.key === ",") { e.preventDefault(); add(draft); }
            else if (e.key === "Backspace" && !draft && tags.length) onChange(tags.slice(0, -1));
          }} />
      </label>
      {(tags.length > 0 || unused.length > 0) && (
        <div className="kx-taglist">
          {tags.map((t) => <button key={t} type="button" data-on="true" aria-label={`Remove ${t}`} onClick={() => onChange(tags.filter((x) => x !== t))}>{t}<X size={14} aria-hidden /></button>)}
          {unused.map((t) => <button key={t} type="button" aria-label={`Add ${t}`} onClick={() => add(t)}><Plus size={14} aria-hidden />{t}</button>)}
        </div>
      )}
    </div>
  );
}

/** Stop-and-think sheet before something that can't be undone. */
export function ConfirmSheet({ title, keep, go, going, hue = HUES.coral, disabled, onConfirm, onClose, children }: {
  title: string; keep: string; go: string; going: string; hue?: Hue; disabled?: boolean; onConfirm: () => Promise<unknown>; onClose: () => void; children: React.ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Sheet open onClose={onClose} title={title} hue={hue}>
      <div className="vb-sheet-body"><div data-full="true" className="kx-prose">{children}</div></div>
      <footer>
        <button type="button" className="vb-btn vb-btn-quiet" onClick={onClose}>{keep}</button>
        <button type="button" className="vb-btn" disabled={busy || disabled} onClick={async () => { setBusy(true); await onConfirm(); setBusy(false); }}>{busy ? going : go}</button>
      </footer>
    </Sheet>
  );
}
