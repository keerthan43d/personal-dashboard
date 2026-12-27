"use client";
import { useState } from "react";
import { format } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, ExternalLink, Play } from "lucide-react";
import { attempt } from "@/components/kinetic/actions";
import { HUES } from "@/components/kinetic/hues";
import { ConfirmDelete } from "@/components/kinetic/parts";
import { useStupaStore } from "./stupa-store";
import type { StupaTag, StupaThought, StupaVideo } from "@/lib/db/stupa-repository";

const PAPERS = [HUES.violet.pale, HUES.marigold.pale, HUES.green.pale, HUES.pink.pale, HUES.sky.pale];
const out = { opacity: 0, scale: 0.5, y: 60 };

function Tags({ ids, tags }: { ids: string[]; tags: StupaTag[] }) {
  const mine = tags.filter((t) => ids.includes(t.id));
  if (!mine.length) return null;
  return <div className="st-tags">{mine.map((t) => <span key={t.id}><i style={{ background: t.color }} aria-hidden />{t.name}</span>)}</div>;
}

export function Videos({ videos, tags }: { videos: StupaVideo[]; tags: StupaTag[] }) {
  const removeVideo = useStupaStore((s) => s.removeVideo);
  const [playing, setPlaying] = useState<string | null>(null);
  return (
    <div className="st-wall">
      <AnimatePresence initial={false}>
        {videos.map((v, i) => (
          <motion.article key={v.id} className="st-video" style={{ animationDelay: `${Math.min(i, 16) * 45}ms` }} exit={out} transition={{ duration: 0.3 }}>
            {v.platform === "youtube" && v.videoId ? (
              playing === v.id ? (
                <span className="st-screen" data-playing="true"><iframe src={`https://www.youtube.com/embed/${v.videoId}?autoplay=1&rel=0`} title={v.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /></span>
              ) : (
                <button type="button" className="st-screen" aria-label={`Play ${v.title}`} onClick={() => setPlaying(v.id)}><Picture src={v.thumbnailUrl} /><span className="st-play"><Play size={30} fill="currentColor" aria-hidden /></span></button>
              )
            ) : (
              <a className="st-screen" href={v.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${v.title}`} style={v.thumbnailUrl ? undefined : { background: HUES.pink.color }}><Picture src={v.thumbnailUrl} /><span className="st-play"><ArrowUpRight size={34} aria-hidden /></span></a>
            )}
            <h3>{v.title}</h3>
            {v.note && <p>{v.note}</p>}
            <Tags ids={v.tagIds} tags={tags} />
            <div className="st-foot">
              <span>{v.platform === "youtube" ? "YouTube" : "Instagram"}, {format(new Date(v.createdAt), "d MMM yyyy")}</span>
              <a className="vb-round" href={v.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${v.title} on ${v.platform === "youtube" ? "YouTube" : "Instagram"}`} title="Open original"><ExternalLink size={17} /></a>
              <ConfirmDelete label={`Delete ${v.title}`} onConfirm={() => void attempt(() => removeVideo(v.id))} />
            </div>
          </motion.article>
        ))}
      </AnimatePresence>
    </div>
  );
}

function Picture({ src }: { src: string | null }) {
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = "none"; }} /> : null;
}

export function Thoughts({ thoughts, tags }: { thoughts: StupaThought[]; tags: StupaTag[] }) {
  const removeThought = useStupaStore((s) => s.removeThought);
  return (
    <div className="st-thoughts">
      <AnimatePresence initial={false}>
        {thoughts.map((t, i) => (
          <motion.article key={t.id} className="kx-card" exit={out} transition={{ duration: 0.3 }}
            style={{ background: PAPERS[[...t.id].reduce((a, c) => a + c.charCodeAt(0), 0) % PAPERS.length], animationDelay: `${Math.min(i, 16) * 60}ms` }}>
            <p>{t.content}</p>
            <Tags ids={t.tagIds} tags={tags} />
            <footer><small>{format(new Date(t.createdAt), "d MMMM yyyy, h:mm a")}</small><ConfirmDelete label="Delete reflection" onConfirm={() => void attempt(() => removeThought(t.id))} /></footer>
          </motion.article>
        ))}
      </AnimatePresence>
    </div>
  );
}
