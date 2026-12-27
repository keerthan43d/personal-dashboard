"use client";
/** Forms for The Stupa. Mount each only while it is open. */
import { useRef, useState } from "react";
import { Pencil } from "lucide-react";
import { attempt } from "@/components/kinetic/actions";
import { HUES } from "@/components/kinetic/hues";
import { Dots } from "@/components/kinetic/layout";
import { ConfirmDelete } from "@/components/kinetic/parts";
import { AreaField, FieldGroup, Sheet, SheetForm, TextField } from "@/components/kinetic/sheet";
import { useStupaStore } from "./stupa-store";

const youTubeId = (url: string) => url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|v\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)?.[1] ?? null;
const platformOf = (url: string) => (/youtube\.com|youtu\.be/.test(url) ? "youtube" as const : /instagram\.com/.test(url) ? "instagram" as const : null);

function TagPicker({ picked, onChange }: { picked: string[]; onChange: (ids: string[]) => void }) {
  const tags = useStupaStore((s) => s.tags);
  if (!tags.length) return null;
  return (
    <FieldGroup full label="Tags">
      <div className="kx-taglist">
        {tags.map((t) => {
          const on = picked.includes(t.id);
          return <button key={t.id} type="button" data-on={on} aria-pressed={on} onClick={() => onChange(on ? picked.filter((x) => x !== t.id) : [...picked, t.id])}>{t.name}</button>;
        })}
      </div>
    </FieldGroup>
  );
}

export function VideoSheet({ onClose }: { onClose: () => void }) {
  const addVideo = useStupaStore((s) => s.addVideo);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [image, setImage] = useState("");
  const [note, setNote] = useState("");
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [look, setLook] = useState<"idle" | "busy" | "failed">("idle");
  const [saving, setSaving] = useState(false);
  const latest = useRef("");

  const link = url.trim();
  const platform = platformOf(link);
  const videoId = platform === "youtube" ? youTubeId(link) : null;
  const thumb = image.trim() || (videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : "");

  async function changeUrl(v: string) {
    setUrl(v);
    const next = v.trim();
    latest.current = next;
    if (platformOf(next) !== "youtube" || !youTubeId(next)) { setLook("idle"); return; }
    setLook("busy");
    setImage("");
    try {
      const res = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(next)}&format=json`);
      if (!res.ok) throw new Error(String(res.status));
      const meta = (await res.json()) as { title: string; thumbnail_url: string };
      if (latest.current !== next) return;
      setTitle(meta.title);
      setImage(meta.thumbnail_url);
      setLook("idle");
    } catch {
      if (latest.current === next) setLook("failed");
    }
  }

  async function save() {
    if (!platform) return;
    setSaving(true);
    if (await attempt(() => addVideo({ platform, url: link, videoId, title: title.trim(), thumbnailUrl: thumb || null, note: note.trim() || null, tagIds }))) onClose();
    else setSaving(false);
  }
  return (
    <Sheet open onClose={onClose} title="Save a video" hue={HUES.coral}>
      <SheetForm onSubmit={save} onCancel={onClose} submit="Save video" saving={saving} disabled={!platform || !title.trim()}>
        <TextField full type="url" autoFocus label="YouTube or Instagram link" value={url} onChange={changeUrl}
          hint={link && !platform ? "Only YouTube and Instagram links work here." : look === "failed" ? "The title couldn't be fetched. Type it below." : platform === "instagram" ? "Instagram doesn't share titles, so type one below." : undefined} />
        <TextField full label="Title" value={title} onChange={setTitle} />
        {look === "busy" && <p data-full="true" className="kx-wait">Getting the title<Dots /></p>}
        {platform === "instagram" && <TextField full type="url" label="Picture link, if you have one" value={image} onChange={setImage} />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {thumb && <span className="st-screen" data-full="true"><img src={thumb} alt="" /></span>}
        <AreaField label="Why it moves you" value={note} onChange={setNote} />
        <TagPicker picked={tagIds} onChange={setTagIds} />
      </SheetForm>
    </Sheet>
  );
}

export function ThoughtSheet({ onClose }: { onClose: () => void }) {
  const addThought = useStupaStore((s) => s.addThought);
  const [content, setContent] = useState("");
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  async function save() {
    setSaving(true);
    if (await attempt(() => addThought(content.trim(), tagIds))) onClose();
    else setSaving(false);
  }
  return (
    <Sheet open onClose={onClose} title="Write a reflection" hue={HUES.violet}>
      <SheetForm onSubmit={save} onCancel={onClose} submit="Save reflection" saving={saving} disabled={!content.trim()}>
        <AreaField autoFocus label="What's on your mind" value={content} onChange={setContent} style={{ minHeight: 170, fontSize: 18 }} />
        <TagPicker picked={tagIds} onChange={setTagIds} />
      </SheetForm>
    </Sheet>
  );
}

const COLORS = [["#FFD600", "Yellow"], ["#E60012", "Red"], ["#FFFFFF", "White"], ["#9B59B6", "Purple"], ["#2ECC71", "Green"], ["#3498DB", "Blue"], ["#FF6B35", "Orange"], ["#00BCD4", "Teal"]] as const;

export function TagsSheet({ onClose }: { onClose: () => void }) {
  const { tags, addTag, editTag, removeTag } = useStupaStore();
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [color, setColor] = useState("#FFD600");
  const [saving, setSaving] = useState(false);
  const reset = () => { setEditing(null); setName(""); setColor("#FFD600"); };

  async function save() {
    setSaving(true);
    if (await attempt(() => (editing ? editTag(editing, { name: name.trim(), color }) : addTag(name.trim(), color)))) reset();
    setSaving(false);
  }
  return (
    <Sheet open onClose={onClose} title="Tags" hue={HUES.sky}>
      <form className="vb-sheet-form" onSubmit={(e) => { e.preventDefault(); if (name.trim() && !saving) void save(); }}>
        <div className="vb-sheet-body">
          <div className="st-new vb-form">
            <TextField label={editing ? "Rename tag" : "New tag"} value={name} onChange={setName} />
            <div className="st-colors" role="group" aria-label="Colour">
              {COLORS.map(([c, n]) => <button key={c} type="button" aria-label={n} title={n} aria-pressed={color.toUpperCase() === c} style={{ background: c }} onClick={() => setColor(c)} />)}
              <label>Any colour <input type="color" value={color} onChange={(e) => setColor(e.target.value)} /></label>
            </div>
            <div className="kx-go">
              <button type="submit" className="vb-btn" disabled={!name.trim() || saving}>{saving ? "Saving" : editing ? "Save tag" : "Add tag"}</button>
              {editing && <button type="button" className="vb-btn vb-btn-quiet" onClick={reset}>Cancel</button>}
            </div>
          </div>
          <ul className="st-taglist">
            {tags.map((t) => (
              <li key={t.id}>
                <i style={{ background: t.color }} aria-hidden /><b>{t.name}</b>
                <button type="button" className="vb-round" aria-label={`Edit ${t.name}`} title="Edit" onClick={() => { setEditing(t.id); setName(t.name); setColor(t.color); }}><Pencil size={16} /></button>
                <ConfirmDelete label={`Delete ${t.name}`} onConfirm={() => { if (editing === t.id) reset(); void attempt(() => removeTag(t.id)); }} />
              </li>
            ))}
          </ul>
        </div>
        <footer><button type="button" className="vb-btn vb-btn-quiet" onClick={onClose}>Done</button></footer>
      </form>
    </Sheet>
  );
}
