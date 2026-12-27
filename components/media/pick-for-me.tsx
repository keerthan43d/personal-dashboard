"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Play, Shuffle } from "lucide-react";
import { Tile } from "@/components/kinetic/parts";
import { burstFrom } from "@/components/kinetic/fx";
import { PARTY } from "@/components/kinetic/hues";
import { attempt } from "./actions";
import { Cover } from "./cover";
import type { Item, Media } from "./use-media";

const SPINS = 16;

/** Spins through the wish list like a slot machine and stops on one. */
export function PickForMe({ media: { kind, items, setStatus } }: { media: Media }) {
  const pool = items.filter((i) => i.status === kind.wish);
  const [run, setRun] = useState<{ n: number; strip: Item[] } | null>(null);
  const [landed, setLanded] = useState(false);
  const reel = useRef<HTMLDivElement>(null);
  const picked = run?.strip.at(-1);
  // Still on the wish list? Starting or removing it puts the reel away.
  const live = picked && pool.some((i) => i.id === picked.id) ? run : null;

  function spin() {
    const others = pool.length > 1 ? pool.filter((i) => i.id !== picked?.id) : pool;
    const winner = others[Math.floor(Math.random() * others.length)];
    const offset = Math.floor(Math.random() * pool.length);
    setLanded(false);
    setRun((r) => ({ n: (r?.n ?? 0) + 1, strip: [...Array.from({ length: SPINS }, (_, i) => pool[(offset + i) % pool.length]), winner] }));
  }

  return (
    <Tile hue={kind.hue} level={landed && live ? 0.94 : pool.length ? 0.4 : 0} wide label="Pick for me" className="md-tile md-pick">
      <div className="md-pick-in">
        <div>
          <h2 aria-live="polite">{landed && live && picked ? picked.title : pool.length ? kind.pickHint : kind.pickEmpty}</h2>
          {landed && live && picked && <p>{[picked.by, picked.year].filter(Boolean).join(", ")}</p>}
          <div className="vb-line md-pick-go">
            {landed && live && picked && (
              <button type="button" className="vb-btn" onClick={(e) => { burstFrom(e.currentTarget, PARTY, 34, 1.4); void attempt(() => setStatus(picked.id, kind.now)); }}><Play size={19} aria-hidden /> {kind.start}</button>
            )}
            <button type="button" className={`vb-btn${landed && live ? " vb-btn-quiet" : ""}`} disabled={!pool.length || (!!live && !landed)} onClick={spin}>
              <Shuffle size={19} aria-hidden /> {live && !landed ? "Spinning" : landed && live ? "Pick again" : "Pick for me"}
            </button>
          </div>
        </div>
        {live && picked ? (
          <div className="md-reel" data-landed={landed} ref={reel}>
            <motion.div key={live.n} initial={{ y: "0%" }} animate={{ y: `${(-100 * SPINS) / (SPINS + 1)}%` }} transition={{ duration: 2.8, ease: [0.12, 0.72, 0.12, 1.015] }}
              onAnimationComplete={() => { setLanded(true); if (reel.current) burstFrom(reel.current, PARTY, 44, 1.6); }}>
              {live.strip.map((i, n) => <div key={n}><Cover item={i} shape={kind.shape} eager /></div>)}
            </motion.div>
            {landed && <Link href={`${kind.route}/${picked.id}`} aria-label={`Open ${picked.title}`} />}
          </div>
        ) : (
          <div className="md-fan" aria-hidden>{pool.slice(0, 3).map((i) => <div key={i.id}><Cover item={i} shape={kind.shape} eager /></div>)}</div>
        )}
      </div>
    </Tile>
  );
}
