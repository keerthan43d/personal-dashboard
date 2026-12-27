"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { ArrowUpRight, PenLine, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { api, messageOf } from "@/components/kinetic/actions";
import { HUES } from "@/components/kinetic/hues";
import { Dots, Hero, Loading } from "@/components/kinetic/layout";
import { KineticPage } from "@/components/kinetic/page";
import { Pills } from "@/components/kinetic/parts";
import { stashNewsSeed } from "@/lib/news/handoff";
import { NEWS_CATEGORIES } from "@/lib/news/sources";
import "@/components/news/news.css";

type NewsItem = { title: string; link: string; source: string; publishedAt: string | null; snippet: string; category: string };
const LOOKS = [HUES.marigold, HUES.sky, HUES.coral, HUES.green, HUES.violet, HUES.pink];

export default function NewsPage() {
  const router = useRouter();
  const [cat, setCat] = useState(NEWS_CATEGORIES[0].id);
  const [turn, setTurn] = useState(0);
  const [feed, setFeed] = useState<{ key: string; items?: NewsItem[] } | null>(null);
  const [writing, setWriting] = useState<string | null>(null);

  const key = `${cat}:${turn}`;
  useEffect(() => {
    let live = true; // a slower answer for the previous category must not land here
    api<{ items?: NewsItem[] }>(`/api/news?category=${cat}`).then(
      (d) => live && setFeed({ key, items: d.items ?? [] }),
      (e) => { console.error("[News] load error:", e); if (live) setFeed({ key }); },
    );
    return () => { live = false; };
  }, [cat, key]);

  const index = NEWS_CATEGORIES.findIndex((c) => c.id === cat);
  const label = NEWS_CATEGORIES[index].label;
  const state = feed?.key !== key ? "loading" : feed.items ? "ready" : "failed";
  const items = state === "ready" ? feed!.items! : [];

  async function write(item: NewsItem) {
    setWriting(item.link);
    try {
      const { research } = await api<{ research: string }>("/api/news/enrich", { title: item.title, link: item.link, snippet: item.snippet, source: item.source });
      stashNewsSeed({ title: item.title, category: label, research, link: item.link, source: item.source });
      router.push("/linkedin-workflow");
    } catch (e) {
      toast.error(messageOf(e));
      setWriting(null);
    }
  }

  return (
    <KineticPage title="News">
      <Hero sub="Pick a story to turn into a post." actions={
        <button type="button" className="vb-btn vb-btn-light" disabled={state === "loading"} onClick={() => setTurn((t) => t + 1)}><RefreshCw size={18} aria-hidden /> Refresh</button>
      }><span>{label}</span></Hero>
      <div className="kx-bar" style={{ marginTop: 0 }}>
        <Pills label="Topic" value={cat} onChange={setCat} color={LOOKS[index % LOOKS.length].color} options={NEWS_CATEGORIES.map((c) => ({ value: c.id, label: c.label }))} />
      </div>
      <Loading state={state} what={`the latest in ${label}`} onRetry={() => setTurn((t) => t + 1)} />
      {state === "ready" && !items.length && <p className="vb-empty">No stories right now. Try refreshing in a while.</p>}
      <div className="nw-grid" key={key}>
        {items.map((item, i) => {
          const look = LOOKS[(index + i) % LOOKS.length];
          return (
            <article key={item.link} className="kx-card" style={{ background: i ? look.pale : look.color, animationDelay: `${Math.min(i, 14) * 50}ms` }}>
              <small>{item.source}{item.publishedAt && `, ${formatDistanceToNow(new Date(item.publishedAt), { addSuffix: true })}`}</small>
              <h3>{item.title}</h3>
              {item.snippet && <p>{item.snippet}</p>}
              <footer>
                <button type="button" className="vb-btn" disabled={!!writing} onClick={() => write(item)}>{writing === item.link ? <>Researching <Dots /></> : <><PenLine size={17} aria-hidden /> Write a post</>}</button>
                <a className="vb-btn vb-btn-quiet" href={item.link} target="_blank" rel="noopener noreferrer">Read <ArrowUpRight size={17} aria-hidden /></a>
              </footer>
            </article>
          );
        })}
      </div>
    </KineticPage>
  );
}
