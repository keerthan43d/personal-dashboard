"use client";
import { use, useEffect, useState } from "react";
import { BookOpen } from "lucide-react";
import { toast } from "sonner";
import { ChatLog, Composer, type Turn } from "@/components/chat/chat";
import { Face } from "@/components/gods/face";
import { AddSource, SourceList } from "@/components/gods/sources";
import { godHue, motto, type God, type GodSource } from "@/components/gods/types";
import { api, messageOf } from "@/components/kinetic/actions";
import { Back, Loading } from "@/components/kinetic/layout";
import { KineticPage } from "@/components/kinetic/page";
import { Sheet } from "@/components/kinetic/sheet";
import "@/components/gods/gods.css";

export default function GodChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [state, setState] = useState<"loading" | "ready" | "failed" | "missing">("loading");
  const [god, setGod] = useState<God | null>(null);
  const [sources, setSources] = useState<GodSource[]>([]);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);

  useEffect(() => {
    if (state !== "loading") return;
    fetch(`/api/gods/${id}`).then(async (res) => {
      if (res.status === 404) { setState("missing"); return; }
      if (!res.ok) throw new Error(String(res.status));
      const d = (await res.json()) as { god: God; sources: GodSource[] };
      setGod(d.god);
      setSources(d.sources ?? []);
      setState("ready");
    }).catch((e) => { console.error("[Gods] load error:", e); setState("failed"); });
  }, [id, state]);

  async function send() {
    const mine: Turn = { role: "user", content: input.trim() };
    setTurns([...turns, mine, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    try {
      const d = await api<{ reply?: string }>(`/api/gods/${id}/chat`, { message: mine.content, history: turns.filter((t) => t.content).slice(-12) });
      setTurns([...turns, mine, { role: "assistant", content: d.reply ?? "" }]);
    } catch (e) {
      toast.error(messageOf(e));
      setTurns(turns);
      setInput(mine.content);
    } finally {
      setBusy(false);
    }
  }

  if (!god) {
    return (
      <KineticPage title="Gods of Marketing">
        <Back href="/gods">All legends</Back>
        {state === "missing" ? <p className="vb-empty">This legend doesn&apos;t exist any more.</p> : <Loading state={state === "failed" ? "failed" : "loading"} what="this legend" onRetry={() => setState("loading")} />}
      </KineticPage>
    );
  }
  const hue = godHue(god.id);
  const hello: Turn = { role: "assistant", content: `I am ${god.name}${god.title ? `, the ${god.title.replace(/^the /i, "")}` : ""}. Ask me anything.` };
  return (
    <KineticPage title="Gods of Marketing" subtitle={god.name}>
      <div className="ch-page">
        <Back href="/gods">All legends</Back>
        <header className="go-top" style={{ background: hue.color }}>
          <Face god={god} />
          <div><h1>{god.name}</h1>{(god.tagline || god.title) && <p>{god.tagline ? motto(god.tagline) : god.title}</p>}</div>
          <button type="button" className="vb-btn vb-btn-quiet" onClick={() => setReading(true)}><BookOpen size={18} aria-hidden /> {sources.length ? `${sources.length} ${sources.length === 1 ? "source" : "sources"}` : "Add sources"}</button>
        </header>
        <div style={{ height: 14 }} />
        <ChatLog turns={[hello, ...turns]} hue={hue} busy={busy} />
        <Composer value={input} onChange={setInput} onSend={send} busy={busy} placeholder={`Ask ${god.name}`} hue={hue} />
      </div>
      {reading && (
        <Sheet open wide onClose={() => setReading(false)} title={`What ${god.name} has read`} hue={hue}>
          <div className="vb-sheet-body" style={{ paddingBottom: 24 }}>
            {!sources.length && <p data-full="true">Nothing yet. Add books, essays or speeches, and the answers will draw on them.</p>}
            <SourceList godId={god.id} sources={sources} onRemoved={(sid) => setSources((all) => all.filter((s) => s.id !== sid))} />
            <AddSource godId={god.id} godName={god.name} onAdded={(s) => setSources((all) => [...all, s])} />
          </div>
        </Sheet>
      )}
    </KineticPage>
  );
}
