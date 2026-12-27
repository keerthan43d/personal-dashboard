"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { KineticPage } from "@/components/kinetic/page";
import { ConfirmDelete, Pills } from "@/components/kinetic/parts";
import { Stars } from "@/components/kinetic/sheet";
import { burstFrom } from "@/components/kinetic/fx";
import { PARTY } from "@/components/kinetic/hues";
import { attempt } from "./actions";
import { Cover } from "./cover";
import type { Item, Media } from "./use-media";
import "./media.css";

export function MediaDetail({ id, media, dialog, children }: {
  id: string; media: Media;
  dialog: (close: () => void) => React.ReactNode;
  children?: (item: Item) => React.ReactNode;
}) {
  const { kind, items, load, setStatus, rate, remove } = media;
  const router = useRouter();
  const item = items.find((i) => i.id === id);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let live = true;
    load().then(() => live && setState("ready"), (e) => { console.error("[Media] load error:", e); if (live) setState("failed"); });
    return () => { live = false; };
  }, [load]);

  const back = <Link href={kind.route} className="md-back"><ArrowLeft size={18} aria-hidden /> {kind.title}</Link>;
  if (!item) {
    return (
      <KineticPage title={kind.title}>
        {back}
        <p className="vb-empty">{state === "loading" ? `Getting this ${kind.one}.` : state === "failed" ? `This ${kind.one} didn't load. Check your connection and refresh.` : `This ${kind.one} isn't here any more.`}</p>
      </KineticPage>
    );
  }
  return (
    <KineticPage title={kind.title} subtitle={item.title}>
      {back}
      <article className="md-one md-tile" style={{ background: kind.hue.color }}>
        <div className="md-one-cover"><Cover key={item.id} item={item} shape={kind.shape} eager /></div>
        <div className="md-one-text">
          <h1>{item.title}</h1>
          {(item.by || item.year) && <p className="md-by">{[item.by, item.year].filter(Boolean).join(", ")}</p>}
          <div className="md-rate" onClick={(e) => { const star = (e.target as Element).closest("button"); if (star) burstFrom(star, PARTY, 14, 0.9); }}>
            <Stars value={item.rating ?? 0} max={kind.max} size={kind.max > 5 ? 32 : 44} onRate={(n) => void attempt(() => rate(id, n))} />
          </div>
          <Pills ink label="Status" value={item.status} options={kind.statuses} onChange={(s) => void attempt(() => setStatus(id, s))} />
          {item.facts.length > 0 && <ul className="md-facts">{item.facts.map((f) => <li key={f}>{f}</li>)}</ul>}
          {item.tags.length > 0 && <p>{item.tags.join(", ")}</p>}
          <div className="vb-line">
            <button type="button" className="vb-btn" onClick={() => setEditing(true)}><Pencil size={17} aria-hidden /> Edit</button>
            <ConfirmDelete label={`Remove ${item.title}`} onConfirm={async () => { if (await attempt(() => remove(id))) router.push(kind.route); }} />
          </div>
        </div>
      </article>
      {item.notes && <section className="md-notes"><h2>Notes</h2><p>{item.notes}</p></section>}
      {children?.(item)}
      {editing && dialog(() => setEditing(false))}
    </KineticPage>
  );
}
