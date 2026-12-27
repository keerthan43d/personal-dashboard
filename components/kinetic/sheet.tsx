"use client";
/** Dialog and form fields in the kinetic look. */
import { useId } from "react";
import { Dialog } from "radix-ui";
import { Star, X } from "lucide-react";
import { anek } from "./font";
import { HUES, type Hue } from "./hues";
import "./kinetic.css";

export function Sheet({ open, onClose, title, hue = HUES.marigold, wide, children }: {
  open: boolean; onClose: () => void; title: string; hue?: Hue; wide?: boolean; children: React.ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="vb-scrim" />
        <Dialog.Content className={`vb-sheet ${anek.className}`} data-wide={wide} style={{ background: hue.pale }} aria-describedby={undefined}>
          <header className="vb-sheet-head" style={{ background: hue.color }}>
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className="vb-round" aria-label="Close"><X size={20} /></Dialog.Close>
          </header>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Form body plus its action row. */
export function SheetForm({ onSubmit, onCancel, submit, saving, disabled, children }: {
  onSubmit: () => void; onCancel: () => void; submit: string; saving: boolean; disabled?: boolean; children: React.ReactNode;
}) {
  return (
    <form className="vb-sheet-form" onSubmit={(e) => { e.preventDefault(); if (!disabled && !saving) onSubmit(); }}>
      <div className="vb-sheet-body">{children}</div>
      <footer>
        <button type="button" className="vb-btn vb-btn-quiet" onClick={onCancel}>Cancel</button>
        <button type="submit" className="vb-btn" disabled={saving || disabled}>{saving ? "Saving" : submit}</button>
      </footer>
    </form>
  );
}

type FieldProps = { label: string; value: string; onChange: (v: string) => void; full?: boolean; hint?: string };

export function TextField({ label, value, onChange, full, hint, ...rest }: FieldProps &
  Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return (
    <label className="vb-field" data-full={full}>
      <span>{label}</span>
      <input autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function AreaField({ label, value, onChange, full = true, ...rest }: Omit<FieldProps, "hint"> &
  Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange">) {
  return (
    <label className="vb-field" data-full={full}>
      <span>{label}</span>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
    </label>
  );
}

export function SelectField({ label, value, onChange, full, options }: Omit<FieldProps, "hint"> & {
  options: readonly { value: string; label: string }[];
}) {
  return (
    <label className="vb-field" data-full={full}>
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

/** A labelled slot for anything that isn't a plain input. */
export function FieldGroup({ label, full, children }: { label: string; full?: boolean; children: React.ReactNode }) {
  const id = useId();
  return (
    <div className="vb-field" role="group" aria-labelledby={id} data-full={full}>
      <span id={id}>{label}</span>
      {children}
    </div>
  );
}

/** Star rating. Read only without `onRate`. */
export function Stars({ value, max, onRate, size = 22 }: { value: number; max: number; onRate?: (n: number) => void; size?: number }) {
  if (!onRate) {
    return (
      <span className="vb-stars" role="img" aria-label={value ? `${value} out of ${max}` : "Not rated"}>
        {Array.from({ length: max }, (_, i) => <Star key={i} size={size} data-on={i < value} />)}
      </span>
    );
  }
  return (
    <div className="vb-stars" role="group" aria-label="Rating">
      {Array.from({ length: max }, (_, i) => (
        <button key={i} type="button" aria-pressed={i < value} aria-label={`${i + 1} out of ${max}`} onClick={() => onRate(i + 1)}>
          <Star size={size} data-on={i < value} style={{ transitionDelay: `${i * 25}ms` }} />
        </button>
      ))}
    </div>
  );
}
