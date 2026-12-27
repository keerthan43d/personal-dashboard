"use client";
import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { Dots } from "@/components/kinetic/layout";
import type { Hue } from "@/components/kinetic/hues";
import "./chat.css";

export type Turn = { role: "user" | "assistant"; content: string; by?: string };

/** The conversation. An empty reply shows as thinking while `busy`. */
export function ChatLog({ turns, hue, busy }: { turns: Turn[]; hue: Hue; busy: boolean }) {
  const end = useRef<HTMLDivElement>(null);
  const seen = useRef(0);
  useEffect(() => {
    const el = end.current;
    if (!el || !turns.length) return;
    const fresh = turns.length > seen.current;
    seen.current = turns.length;
    // Follow new text only while the reader is still at the bottom.
    if (fresh || el.getBoundingClientRect().top < window.innerHeight + 160) el.scrollIntoView({ block: "end", behavior: fresh ? "smooth" : "auto" });
  }, [turns]);
  return (
    <div className="ch-log" role="log" aria-live="polite" aria-busy={busy}>
      {turns.map((t, i) => (
        <motion.div key={i} className="ch-turn" data-mine={t.role === "user"} style={t.role === "user" ? undefined : { background: hue.color }}
          initial={{ opacity: 0, scale: 0.6, y: 40 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 320, damping: 22 }}>
          {t.by && <small>{t.by}</small>}
          {t.content || (busy && i === turns.length - 1 ? <span className="kx-wait">Thinking <Dots /></span> : "No answer came back. Try again.")}
        </motion.div>
      ))}
      <div ref={end} style={{ scrollMarginBottom: 150 }} />
    </div>
  );
}

/** Message box that stays in reach. Enter sends, Shift+Enter starts a new line. */
export function Composer({ value, onChange, onSend, busy, placeholder, hue, inputRef, children }: {
  value: string; onChange: (v: string) => void; onSend: () => void; busy: boolean; placeholder: string; hue: Hue;
  inputRef?: React.Ref<HTMLTextAreaElement>; children?: React.ReactNode;
}) {
  const ready = !!value.trim() && !busy;
  return (
    <form className="ch-foot" onSubmit={(e) => { e.preventDefault(); if (ready) onSend(); }}>
      <div className="ch-box">
        <textarea ref={inputRef} rows={1} aria-label={placeholder} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (ready) onSend(); } }} />
        {children}
        <button type="submit" className="ch-send" aria-label="Send" disabled={!ready} style={{ background: hue.color }}><ArrowUp size={24} strokeWidth={2.6} aria-hidden /></button>
      </div>
    </form>
  );
}
