"use client";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Plus } from "lucide-react";
import { toast } from "sonner";
import { saveModels, useModels, type ArenaModel } from "@/components/arena/models";
import { ChatLog, Composer, type Turn } from "@/components/chat/chat";
import { messageOf } from "@/components/kinetic/actions";
import { HUES } from "@/components/kinetic/hues";
import { Hero } from "@/components/kinetic/layout";
import { KineticPage } from "@/components/kinetic/page";
import { ConfirmDelete } from "@/components/kinetic/parts";
import { Sheet, TextField } from "@/components/kinetic/sheet";
import "@/components/arena/arena.css";

const LOOKS = [HUES.green, HUES.sky, HUES.marigold, HUES.pink, HUES.violet, HUES.coral];

export default function LlmArenaPage() {
  const models = useModels();
  const [picked, setPicked] = useState<string | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const run = useRef<AbortController | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => () => run.current?.abort(), []);

  const model = models.find((m) => m.id === picked) ?? models[0];
  const hue = LOOKS[models.indexOf(model) % LOOKS.length];

  function newChat() {
    run.current?.abort();
    run.current = null;
    setTurns([]);
    setInput("");
    setBusy(false);
    box.current?.focus();
  }

  async function send() {
    const mine: Turn = { role: "user", content: input.trim() };
    const history = [...turns, mine];
    const ctrl = new AbortController();
    run.current = ctrl;
    setTurns([...history, { role: "assistant", content: "", by: model.name }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/arena/chat", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: ctrl.signal,
        body: JSON.stringify({ model: model.id, messages: history.filter((t) => t.content).map(({ role, content }) => ({ role, content })) }),
      });
      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error);
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let text = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done || ctrl.signal.aborted) break;
        text += value;
        setTurns([...history, { role: "assistant", content: text, by: model.name }]);
      }
    } catch (e) {
      if (ctrl.signal.aborted) return;
      toast.error(messageOf(e));
      setTurns(turns); // give the question back to try again
      setInput(mine.content);
    } finally {
      if (run.current === ctrl) { run.current = null; setBusy(false); }
    }
  }

  return (
    <KineticPage title="LLM Arena" subtitle={turns.length ? model.name : undefined}>
      <div className="ch-page">
        {turns.length ? <ChatLog turns={turns} hue={hue} busy={busy} /> : (
          <div style={{ flex: 1 }}>
            <Hero sub={`You're talking to ${model.name}. Ask it anything, or switch models halfway to compare.`}><span>Test a model</span></Hero>
          </div>
        )}
        <Composer value={input} onChange={setInput} onSend={send} busy={busy} placeholder="Write a message" hue={hue} inputRef={box}>
          <button type="button" className="ar-pick" onClick={() => setChoosing(true)} aria-label={`Model: ${model.name}. Change`}><i style={{ background: hue.color }} aria-hidden /><span>{model.name}</span><ChevronDown size={18} aria-hidden /></button>
          {turns.length > 0 && <button type="button" className="vb-round" style={{ width: 48, height: 48 }} aria-label="New chat" title="New chat" onClick={newChat}><Plus size={24} /></button>}
        </Composer>
      </div>
      {choosing && <ModelSheet models={models} current={model} onPick={(id) => { setPicked(id); setChoosing(false); }} onClose={() => setChoosing(false)} />}
    </KineticPage>
  );
}

function ModelSheet({ models, current, onPick, onClose }: { models: ArenaModel[]; current: ArenaModel; onPick: (id: string) => void; onClose: () => void }) {
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  function add() {
    const clean = id.trim();
    if (!models.some((m) => m.id === clean)) saveModels([...models, { id: clean, name: name.trim() || clean }]);
    onPick(clean);
  }
  return (
    <Sheet open onClose={onClose} title="Pick a model" hue={LOOKS[models.indexOf(current) % LOOKS.length]}>
      <div className="vb-sheet-body" style={{ paddingBottom: 24 }}>
        <ul className="ar-models" data-full="true">
          {models.map((m, i) => (
            <li key={m.id}>
              <button type="button" aria-pressed={m.id === current.id} onClick={() => onPick(m.id)}>
                <i style={{ background: LOOKS[i % LOOKS.length].color }} aria-hidden>{m.id === current.id && <Check size={18} strokeWidth={3} />}</i>
                <span><b>{m.name}</b><small>{m.id}</small></span>
              </button>
              {models.length > 1 && <ConfirmDelete label={`Remove ${m.name}`} onConfirm={() => saveModels(models.filter((x) => x.id !== m.id))} />}
            </li>
          ))}
        </ul>
        <form className="vb-form" data-full="true" onSubmit={(e) => { e.preventDefault(); if (id.trim()) add(); }}>
          <TextField label="Add a model by its OpenRouter ID" value={id} onChange={setId} placeholder="provider/model-name:free" hint="Copy it from openrouter.ai/models" />
          <TextField label="Name to show, if you like" value={name} onChange={setName} />
          <div className="kx-go"><button type="submit" className="vb-btn" disabled={!id.trim()}>Add and use</button></div>
        </form>
      </div>
    </Sheet>
  );
}
