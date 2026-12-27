"use client";
import { useState } from "react";
import { toast } from "sonner";
import { api, messageOf } from "@/components/kinetic/actions";
import { HUES } from "@/components/kinetic/hues";
import { Dots } from "@/components/kinetic/layout";
import { Tile, TileHead } from "@/components/kinetic/parts";
import { TextField } from "@/components/kinetic/sheet";
import type { JournalEntry, ProblemLog } from "@/lib/db/schemas";

type Mode = "digest" | "reflect" | "ask";

export function AiSection({ entries, problems }: { entries: JournalEntry[]; problems: ProblemLog[] }) {
  const [busy, setBusy] = useState<Mode | null>(null);
  const [answer, setAnswer] = useState<{ title: string; text: string } | null>(null);
  const [question, setQuestion] = useState("");

  async function run(mode: Mode) {
    const asked = question.trim();
    setBusy(mode);
    try {
      const d = await api<{ result?: string }>(`/api/journal/${mode}`, mode === "ask" ? { entries, problems, question: asked } : { entries, problems });
      setAnswer({ title: mode === "digest" ? "This week" : mode === "reflect" ? "This month" : asked, text: d.result || "No answer came back. Try again." });
    } catch (e) {
      toast.error(messageOf(e));
    } finally {
      setBusy(null);
    }
  }
  return (
    <Tile wide hue={HUES.violet} level={busy ? 0.95 : answer ? 0.6 : 0.15} label="Ask your journal">
      <TileHead title="Ask your journal" />
      <form className="in-ask" onSubmit={(e) => { e.preventDefault(); if (question.trim() && !busy) void run("ask"); }}>
        <TextField label="Your question" value={question} onChange={setQuestion} placeholder="When do I do my best work?" />
        <button type="submit" className="vb-btn" disabled={!!busy || !question.trim()}>{busy === "ask" ? <>Thinking <Dots /></> : "Ask"}</button>
      </form>
      <div className="kx-go" style={{ marginTop: 14 }}>
        <button type="button" className="vb-btn vb-btn-quiet" disabled={!!busy} onClick={() => run("digest")}>{busy === "digest" ? <>Reading your week <Dots /></> : "Sum up my week"}</button>
        <button type="button" className="vb-btn vb-btn-quiet" disabled={!!busy} onClick={() => run("reflect")}>{busy === "reflect" ? <>Reading your month <Dots /></> : "Reflect on my month"}</button>
      </div>
      {answer && <div className="in-answer" key={answer.title} aria-live="polite"><h3 style={{ fontSize: 21, marginBottom: 8 }}>{answer.title}</h3>{answer.text}</div>}
    </Tile>
  );
}
