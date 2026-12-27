"use client";
/** What a persona has read: the list, and three ways to add to it. */
import { useRef, useState } from "react";
import { toast } from "sonner";
import { api, attempt, messageOf } from "@/components/kinetic/actions";
import { Dots } from "@/components/kinetic/layout";
import { ConfirmDelete, Pills } from "@/components/kinetic/parts";
import { AreaField, TextField } from "@/components/kinetic/sheet";
import type { GodSource } from "./types";

type Way = "paste" | "file" | "web";
const KIND: Record<Way, string> = { paste: "Pasted text", file: "File", web: "Web research" };

export function SourceList({ godId, sources, onRemoved }: { godId: string; sources: GodSource[]; onRemoved: (id: string) => void }) {
  return (
    <ul className="go-list">
      {sources.map((s) => (
        <li key={s.id}>
          <span>{s.title}<small>{KIND[s.kind]}</small></span>
          <ConfirmDelete label={`Delete ${s.title}`} onConfirm={() => void attempt(async () => { await api(`/api/gods/${godId}/sources/${s.id}`, undefined, { method: "DELETE" }); onRemoved(s.id); }, "That source wasn't deleted. Try again.")} />
        </li>
      ))}
    </ul>
  );
}

export function AddSource({ godId, godName, onAdded }: { godId: string; godName: string; onAdded: (s: GodSource) => void }) {
  const [way, setWay] = useState<Way>("paste");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [topic, setTopic] = useState("");
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState<"read" | "research" | "save" | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  function reset() { setTitle(""); setContent(""); setTopic(""); setFileName(""); }

  async function readFile(file: File | undefined) {
    if (picker.current) picker.current.value = "";
    if (!file) return;
    setFileName(file.name);
    setTitle((t) => t || file.name.replace(/\.[^.]+$/, ""));
    setContent("");
    setBusy("read");
    try {
      const text = file.name.toLowerCase().endsWith(".pdf") ? (await (await import("@/lib/gods/pdf-client")).extractPdfText(file)).text : await file.text();
      if (!text.trim()) throw new Error("There is no text in that file. Scanned pages can't be read.");
      setContent(text);
    } catch (e) {
      toast.error(messageOf(e));
      setFileName("");
    } finally {
      setBusy(null);
    }
  }

  async function research() {
    setBusy("research");
    try {
      const d = await api<{ research?: string }>(`/api/gods/${godId}/research`, { godName, topic: topic.trim() });
      if (!d.research) throw new Error("Nothing came back. Try a different topic.");
      setContent(d.research);
      setTitle(`${godName}: ${topic.trim() || "life and philosophy"}`);
    } catch (e) {
      toast.error(messageOf(e));
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    setBusy("save");
    try {
      const { source } = await api<{ source: GodSource }>(`/api/gods/${godId}/sources`, { title: title.trim(), kind: way, content });
      onAdded(source);
      reset();
      toast.success("Source added");
    } catch (e) {
      toast.error(messageOf(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <form className="vb-form" data-full="true" onSubmit={(e) => { e.preventDefault(); if (!busy && title.trim() && content.trim()) void save(); }}>
      <Pills ink label="Add a source from" value={way} disabled={!!busy} onChange={(w) => { setWay(w); reset(); }} options={[{ value: "paste", label: "Paste text" }, { value: "file", label: "File" }, { value: "web", label: "Web research" }]} />
      {way === "file" && (
        <div className="kx-go">
          <button type="button" className="vb-btn vb-btn-quiet" disabled={!!busy} onClick={() => picker.current?.click()}>{busy === "read" ? <>Reading <Dots /></> : fileName ? "Pick another file" : "Pick a PDF or text file"}</button>
          <input ref={picker} type="file" accept=".pdf,.txt,.md" hidden aria-label="Source file" onChange={(e) => void readFile(e.target.files?.[0])} />
          {content && <b>{fileName}, {content.trim().split(/\s+/).length.toLocaleString("en-IN")} words</b>}
        </div>
      )}
      {way === "web" && (
        <>
          <TextField label="Topic, or leave empty for a full profile" value={topic} onChange={setTopic} />
          <div className="kx-go"><button type="button" className={`vb-btn${content ? " vb-btn-quiet" : ""}`} disabled={!!busy} onClick={research}>{busy === "research" ? <>Researching <Dots /></> : content ? "Research again" : `Research ${godName}`}</button></div>
        </>
      )}
      {(way === "paste" || content) && <TextField label="Title" value={title} onChange={setTitle} />}
      {(way === "paste" || (way === "web" && content)) && <AreaField label={way === "paste" ? "Text" : "What came back. Edit it if you like"} value={content} onChange={setContent} style={{ minHeight: 140 }} />}
      {(way === "paste" || content) && <div className="kx-go"><button type="submit" className="vb-btn" disabled={!!busy || !title.trim() || !content.trim()}>{busy === "save" ? <>Adding <Dots /></> : "Add source"}</button></div>}
    </form>
  );
}
