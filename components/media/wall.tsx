"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Pencil, Plus } from "lucide-react";
import { KineticPage } from "@/components/kinetic/page";
import { ConfirmDelete, Pills, Rolling } from "@/components/kinetic/parts";
import { burstFrom } from "@/components/kinetic/fx";
import { PARTY } from "@/components/kinetic/hues";
import { attempt } from "./actions";
import { Cover } from "./cover";
import { PickForMe } from "./pick-for-me";
import { RateSheet } from "./rate-sheet";
import type { Item, Media } from "./use-media";
import "./media.css";

export function MediaWall({ media, dialog, onTakeaway }: {
  media: Media;
  /** The add/edit form; no id means add. */
  dialog: (id: string | undefined, close: () => void) => React.ReactNode;
  onTakeaway?: (id: string, text: string) => Promise<void>;
}) {
  const { kind, items, load, setStatus, remove } = media;
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [view, setView] = useState("all");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<{ id?: string } | null>(null);
  const [rating, setRating] = useState<string | null>(null);

  useEffect(() => {
    if (state === "loading") load().then(() => setState("ready"), (e) => { console.error("[Media] load error:", e); setState("failed"); });
  }, [state, load]);

  const count = (s: string) => items.filter((i) => i.status === s).length;
  const q = search.trim().toLowerCase();
  const shown = items
    .filter((i) => (view === "all" || i.status === view) && (!q || i.title.toLowerCase().includes(q) || i.by?.toLowerCase().includes(q)))
    .sort((a, b) => Number(b.status === kind.now) - Number(a.status === kind.now));
  const rated = items.filter((i) => i.rating);
  const average = rated.length ? (rated.reduce((s, i) => s + i.rating!, 0) / rated.length).toFixed(1) : null;
  const pages = items.reduce((s, i) => (i.status === kind.done ? s + (i.pages ?? 0) : s), 0);
  const done = count(kind.done);
  const ratingItem = items.find((i) => i.id === rating);

  async function advance(item: Item, to: string, el: Element) {
    burstFrom(el, PARTY, 28, 1.2);
    if ((await attempt(() => setStatus(item.id, to))) && to === kind.done) setRating(item.id);
  }

  return (
    <KineticPage title={kind.title}>
      <section className="md-hero">
        <div>
          <h1><Rolling text={String(done)} /> <span>{kind.counted(done)}</span></h1>
          <p>{[average && `${average} out of ${kind.max} on average`, pages > 0 && `${pages.toLocaleString("en-IN")} pages read`, `${count(kind.wish)} waiting`].filter(Boolean).join(", ")}</p>
        </div>
        <button type="button" className="vb-btn vb-btn-light" onClick={() => setForm({})}><Plus size={20} aria-hidden /> {kind.add}</button>
      </section>

      {state !== "ready" && !items.length ? (
        <div className="vb-empty">
          <p>{state === "failed" ? `Your ${kind.one}s didn't load. Check your connection.` : `Getting your ${kind.one}s.`}</p>
          {state === "failed" && <button type="button" className="vb-btn vb-btn-light" style={{ marginTop: 14 }} onClick={() => setState("loading")}>Try again</button>}
        </div>
      ) : (
        <>
          <PickForMe media={media} />
          <div className="md-bar">
            <Pills label="Show" value={view} onChange={setView} color={kind.hue.color}
              options={[{ value: "all", label: "All", count: items.length }, ...kind.statuses.map((s) => ({ ...s, count: count(s.value) }))]} />
            <input type="search" className="vb-search" placeholder={kind.search} aria-label={kind.search} value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {!shown.length && <p className="vb-empty">{q ? "Nothing matches that search here." : view === "all" ? `No ${kind.one}s yet. Add your first one.` : "Nothing here yet."}</p>}
          <ul className={`md-wall md-wall-${kind.shape}`} onPointerMove={tilt} key={view}>
            <AnimatePresence initial={false}>
              {shown.map((item, i) => {
                const next = kind.next[item.status];
                return (
                  <motion.li key={item.id} className="md-card" style={{ animationDelay: `${Math.min(i, 20) * 35}ms` }} exit={{ opacity: 0, scale: 0.4, y: 80, rotate: 12 }} transition={{ duration: 0.3 }}>
                    <Link href={`${kind.route}/${item.id}`} prefetch={false}>
                      <Cover item={item} shape={kind.shape} />
                      {!!item.rating && <span className="md-score" style={{ background: kind.hue.color }} aria-label={`Rated ${item.rating} out of ${kind.max}`}>{item.rating}</span>}
                      <b>{item.title}</b>
                      <small>{[item.by, item.year].filter(Boolean).join(", ")}</small>
                    </Link>
                    <div className="md-acts">
                      {next
                        ? <button type="button" className="md-next" style={{ "--c": kind.hue.color } as React.CSSProperties} aria-label={`${next.label}: ${item.title}`} onClick={(e) => advance(item, next.to, e.currentTarget)}>{next.label}</button>
                        : <span className="md-state">{kind.statuses.find((s) => s.value === item.status)?.label}</span>}
                      <button type="button" className="vb-round" aria-label={`Edit ${item.title}`} title="Edit" onClick={() => setForm({ id: item.id })}><Pencil size={15} /></button>
                      <ConfirmDelete label={`Remove ${item.title}`} onConfirm={() => void attempt(() => remove(item.id))} />
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        </>
      )}

      {form && dialog(form.id, () => setForm(null))}
      {ratingItem && <RateSheet item={ratingItem} media={media} onTakeaway={onTakeaway && ((t) => onTakeaway(ratingItem.id, t))} onClose={() => setRating(null)} />}
    </KineticPage>
  );
}

/** Covers lean towards the pointer. */
function tilt(e: React.PointerEvent) {
  if (e.pointerType !== "mouse") return;
  const link = (e.target as Element).closest<HTMLElement>(".md-card > a");
  if (!link) return;
  const r = link.getBoundingClientRect();
  link.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 26}deg`);
  link.style.setProperty("--rx", `${(0.5 - (e.clientY - r.top) / r.height) * 20}deg`);
}
