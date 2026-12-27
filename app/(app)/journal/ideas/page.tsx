"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { ArrowUpRight } from "lucide-react";
import { HUES } from "@/components/kinetic/hues";
import { Back, Hero, Loading, type LoadState } from "@/components/kinetic/layout";
import { KineticPage } from "@/components/kinetic/page";
import { Rolling } from "@/components/kinetic/parts";
import { useJournal } from "@/lib/hooks/use-journal";

const PAPERS = [HUES.marigold, HUES.green, HUES.sky, HUES.pink, HUES.violet, HUES.coral];

export default function IdeasPage() {
  const { entries, loadEntries } = useJournal();
  const [state, setState] = useState<LoadState>("loading");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (state === "loading") loadEntries().then(() => setState("ready"), (e) => { console.error("[Ideas] load error:", e); setState("failed"); });
  }, [state, loadEntries]);

  const ideas = [...entries].sort((a, b) => b.date.localeCompare(a.date)).flatMap((e) => e.ideas.map((text, i) => ({ id: `${e.date}-${i}`, text, date: e.date })));
  const q = search.trim().toLowerCase();
  const shown = ideas.filter((i) => !q || i.text.toLowerCase().includes(q));

  return (
    <KineticPage title="Journal" subtitle="Ideas">
      <Back href="/journal">Journal</Back>
      <Hero sub="Every idea from your journal, newest first."><Rolling text={String(ideas.length)} /> <span>{ideas.length === 1 ? "idea caught" : "ideas caught"}</span></Hero>
      <Loading state={state} what="your ideas" onRetry={() => setState("loading")} />
      {state === "ready" && (
        <>
          {ideas.length > 0 && <div className="kx-bar" style={{ marginTop: 0 }}><input type="search" className="vb-search" aria-label="Search ideas" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} /></div>}
          {!shown.length && <p className="vb-empty">{ideas.length ? "No ideas match." : "No ideas in your journal yet."}</p>}
          <div className="kx-cards">
            {shown.map((idea, i) => (
              <article key={idea.id} className="kx-card" style={{ background: PAPERS[i % PAPERS.length].color, animationDelay: `${Math.min(i, 16) * 40}ms` }}>
                <p style={{ fontSize: 20, fontWeight: 600, lineHeight: 1.3 }}>{idea.text}</p>
                <footer>
                  <small>{format(parseISO(idea.date), "d MMM yyyy")}</small>
                  <Link className="vb-round" href={`/journal?date=${idea.date}`} aria-label={`Open the journal for ${format(parseISO(idea.date), "d MMMM yyyy")}`} title="Open that day"><ArrowUpRight size={18} /></Link>
                </footer>
              </article>
            ))}
          </div>
        </>
      )}
    </KineticPage>
  );
}
