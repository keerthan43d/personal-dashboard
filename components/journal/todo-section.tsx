"use client";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { format, parseISO } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import { burstFrom } from "@/components/kinetic/fx";
import { HUES, INK, PARTY } from "@/components/kinetic/hues";
import { ConfirmDelete, Rolling, Tick, Tile, TileHead } from "@/components/kinetic/parts";
import { useTodos } from "./todos-store";

interface Props {
  /** The day being viewed in the journal (yyyy-MM-dd). */
  entryDate: string;
  /** The real current date (yyyy-MM-dd): unfinished plans carry forward to it. */
  today: string;
}

export function TodoSection({ entryDate, today }: Props) {
  const { todos, loaded, load, add, toggle, remove } = useTodos();
  const [text, setText] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!loaded) load(today);
  }, [loaded, load, today]);

  const mine = todos.filter((t) => t.dueDate === entryDate);
  const left = mine.filter((t) => !t.done).length;
  const rows = [...mine.filter((t) => !t.done), ...mine.filter((t) => t.done)];

  async function handleAdd() {
    const v = text.trim();
    if (!v || adding) return;
    setAdding(true);
    try {
      await add(v, entryDate);
      setText("");
    } finally {
      setAdding(false);
    }
  }

  return (
    <Tile hue={HUES.marigold} level={mine.length ? (mine.length - left) / mine.length : 0} label="To-do">
      <TileHead title="To-do">
        {mine.length > 0 && <p>{left ? <><Rolling text={String(left)} /> to go</> : "All done"}</p>}
      </TileHead>

      <form className="jn-add" onSubmit={(e) => { e.preventDefault(); handleAdd(); }}>
        <label className="vb-field">
          <span className="sr-only">New plan</span>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a plan" autoComplete="off" />
        </label>
        <button type="submit" className="vb-btn" disabled={!text.trim() || adding} aria-label="Add plan"><Plus size={20} /></button>
      </form>

      {loaded && mine.length === 0 && <p className="jn-none">Nothing planned for this day.</p>}
      <ul className="jn-todos">
        <AnimatePresence initial={false} mode="popLayout">
          {rows.map((t) => {
            const carried = !t.done && format(parseISO(t.createdAt), "yyyy-MM-dd") < t.dueDate;
            return (
              <motion.li
                key={t.id}
                layout
                data-done={t.done}
                initial={{ opacity: 0, scale: 0.7, y: -30 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, x: 80, rotate: 6 }}
                transition={{ type: "spring", stiffness: 420, damping: 28 }}
              >
                <Tick done={t.done} label={t.text} onClick={(e) => {
                  toggle(t.id, today);
                  if (t.done) return;
                  burstFrom(e.currentTarget, left === 1 ? PARTY : [HUES.marigold.color, INK, "#ffffff"], left === 1 ? 90 : 16, left === 1 ? 1.8 : 0.9);
                }} />
                <span>{t.text}{carried && <small>Carried over</small>}</span>
                <ConfirmDelete label="Delete plan" onConfirm={() => remove(t.id)} />
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </Tile>
  );
}
