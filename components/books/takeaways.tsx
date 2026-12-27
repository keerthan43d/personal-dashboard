"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import { ConfirmDelete, Tile, TileHead } from "@/components/kinetic/parts";
import { burstFrom } from "@/components/kinetic/fx";
import { HUES, PARTY } from "@/components/kinetic/hues";
import { attempt } from "@/components/media/actions";
import { useBooks } from "@/lib/hooks/use-books";

/** What the book left you with. Five of them fill the tile. */
export function Takeaways({ id, list }: { id: string; list: string[] }) {
  const edit = useBooks((s) => s.edit);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);

  async function add(e: React.SyntheticEvent<HTMLElement>) {
    e.preventDefault();
    if (!text.trim() || saving) return;
    const el = e.currentTarget;
    setSaving(true);
    if (await attempt(() => edit(id, { takeaways: [...list, text.trim()] }))) { burstFrom(el, PARTY, 22, 1); setText(""); }
    setSaving(false);
  }
  return (
    <Tile hue={HUES.marigold} level={Math.min(1, list.length / 5)} label="Takeaways" className="md-takeaways">
      <TileHead title="Takeaways">{list.length > 0 && <p>{list.length}</p>}</TileHead>
      <ol>
        <AnimatePresence initial={false}>
          {list.map((t, i) => (
            <motion.li key={`${i}-${t}`} initial={{ opacity: 0, x: -60, rotate: -4 }} animate={{ opacity: 1, x: 0, rotate: 0 }} exit={{ opacity: 0, x: 120 }} transition={{ type: "spring", stiffness: 340, damping: 24 }}>
              <b>{i + 1}</b><span>{t}</span>
              <ConfirmDelete label={`Delete takeaway ${i + 1}`} onConfirm={() => void attempt(() => edit(id, { takeaways: list.filter((_, n) => n !== i) }))} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
      {!list.length && <p>Write down the first thing you want to remember.</p>}
      <form onSubmit={add}>
        <textarea value={text} rows={1} aria-label="New takeaway" placeholder="Add a takeaway" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) void add(e); }} />
        <button type="submit" className="vb-btn" aria-label="Add takeaway" disabled={!text.trim() || saving}><Plus size={22} /></button>
      </form>
    </Tile>
  );
}
