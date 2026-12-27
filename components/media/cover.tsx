"use client";
import { useState } from "react";
import { HUES } from "@/components/kinetic/hues";
import type { Item, Kind } from "./use-media";

const PALETTE = [HUES.marigold, HUES.sky, HUES.pink, HUES.green, HUES.violet, HUES.coral];

/** A film frame, a book that opens, or a TV that switches on. Without a picture, the title is the picture. */
export function Cover({ item, shape, eager }: { item: Pick<Item, "title" | "by" | "image" | "takeaways">; shape: Kind["shape"]; eager?: boolean }) {
  const [broken, setBroken] = useState<string | null>(null);
  const hue = PALETTE[[...item.title].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];
  const notes = item.takeaways?.length ?? 0;
  return (
    <span className={`md-cover md-${shape}`}>
      {shape === "book" && <span className="md-pages" aria-hidden>{notes ? <><b>{notes}</b>{notes === 1 ? "takeaway" : "takeaways"}</> : "Nothing noted yet"}</span>}
      <span className="md-face">
        {item.image && broken !== item.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.image} alt="" loading={eager ? undefined : "lazy"} decoding="async" onError={() => setBroken(item.image!)} />
        ) : (
          <span className="md-blank" style={{ background: hue.color }} aria-hidden><b>{item.title}</b></span>
        )}
        {shape === "tv" && <span className="md-static" aria-hidden />}
      </span>
    </span>
  );
}
