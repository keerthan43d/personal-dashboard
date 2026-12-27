"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import { CreateSheet } from "@/components/gods/create-sheet";
import { Face } from "@/components/gods/face";
import { godHue, motto, type God } from "@/components/gods/types";
import { api, attempt } from "@/components/kinetic/actions";
import { Hero, Loading, type LoadState } from "@/components/kinetic/layout";
import { KineticPage } from "@/components/kinetic/page";
import { ConfirmDelete, Rolling } from "@/components/kinetic/parts";
import "@/components/gods/gods.css";

export default function GodsPage() {
  const [gods, setGods] = useState<God[]>([]);
  const [state, setState] = useState<LoadState>("loading");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (state !== "loading") return;
    api<{ gods: God[] }>("/api/gods").then((d) => { setGods(d.gods ?? []); setState("ready"); }, (e) => { console.error("[Gods] load error:", e); setState("failed"); });
  }, [state]);

  return (
    <KineticPage title="Gods of Marketing">
      <Hero sub="Ask the greats. Each one answers from their own work." actions={state === "ready" && <button type="button" className="vb-btn vb-btn-light" onClick={() => setCreating(true)}><Plus size={20} aria-hidden /> Add a legend</button>}>
        <Rolling text={String(gods.length)} /> <span>{gods.length === 1 ? "legend" : "legends"}</span>
      </Hero>
      <Loading state={state} what="your legends" onRetry={() => setState("loading")} />
      {state === "ready" && !gods.length && <p className="vb-empty">Nobody here yet. Add someone whose advice you want, then give them their books to read.</p>}
      <div className="go-wall">
        <AnimatePresence>
          {gods.map((g, i) => (
            <motion.article key={g.id} className="go-card" style={{ background: godHue(g.id).color, animationDelay: `${Math.min(i, 12) * 70}ms` }} exit={{ opacity: 0, scale: 0.4, rotate: 14 }} transition={{ duration: 0.3 }}>
              <Link href={`/gods/${g.id}`}>
                <Face god={g} />
                <h2>{g.name}</h2>
                {g.title && <p>{g.title}</p>}
                {g.tagline && <p style={{ fontWeight: 500 }}>{motto(g.tagline)}</p>}
                <small>{g.sourceCount ? `${g.sourceCount} ${g.sourceCount === 1 ? "source" : "sources"} read` : "No sources yet"}</small>
              </Link>
              <ConfirmDelete label={`Delete ${g.name}`} onConfirm={() => void attempt(async () => { await api(`/api/gods/${g.id}`, undefined, { method: "DELETE" }); setGods((all) => all.filter((x) => x.id !== g.id)); }, `${g.name} wasn't deleted. Try again.`)} />
            </motion.article>
          ))}
        </AnimatePresence>
      </div>
      {creating && <CreateSheet onClose={() => setCreating(false)} onChanged={(g) => setGods((all) => (all.some((x) => x.id === g.id) ? all.map((x) => (x.id === g.id ? g : x)) : [...all, g]))} />}
    </KineticPage>
  );
}
