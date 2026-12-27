"use client";
import { useEffect, useState } from "react";
import { Plus, Tags } from "lucide-react";
import { HUES } from "@/components/kinetic/hues";
import { Chips, Hero, Loading } from "@/components/kinetic/layout";
import { KineticPage } from "@/components/kinetic/page";
import { Pills } from "@/components/kinetic/parts";
import { TagsSheet, ThoughtSheet, VideoSheet } from "@/components/stupa/sheets";
import { Thoughts, Videos } from "@/components/stupa/streams";
import { useStupaStore } from "@/components/stupa/stupa-store";
import "@/components/stupa/stupa.css";

type View = "videos" | "thoughts";

export default function StupaPage() {
  const { load, loaded, failed, videos, thoughts, tags, activeTags, toggleTagFilter, clearTagFilter } = useStupaStore();
  const [view, setView] = useState<View>("videos");
  const [sheet, setSheet] = useState<"video" | "thought" | "tags" | null>(null);
  useEffect(() => { if (!loaded) void load(); }, [loaded, load]);

  const hit = (x: { tagIds: string[] }) => !activeTags.length || activeTags.some((id) => x.tagIds.includes(id));
  const shown = { videos: videos.filter(hit), thoughts: thoughts.filter(hit) };
  const close = () => setSheet(null);

  return (
    <KineticPage title="The Stupa">
      <Hero sub="Videos that move you and thoughts worth keeping." actions={loaded && <>
        <button type="button" className="vb-btn vb-btn-light" onClick={() => setSheet("video")}><Plus size={20} aria-hidden /> Save a video</button>
        <button type="button" className="vb-btn vb-btn-light" onClick={() => setSheet("thought")}><Plus size={20} aria-hidden /> Write a reflection</button>
      </>}><span>Be still</span></Hero>
      {!loaded ? <Loading state={failed ? "failed" : "loading"} what="your sanctuary" onRetry={() => void load()} /> : (
        <>
          <div className="kx-bar">
            <Pills label="Show" value={view} onChange={setView} color={view === "videos" ? HUES.coral.color : HUES.violet.color} options={[
              { value: "videos", label: "Videos", count: shown.videos.length }, { value: "thoughts", label: "Reflections", count: shown.thoughts.length }]} />
            <button type="button" className="vb-btn vb-btn-quiet" onClick={() => setSheet("tags")}><Tags size={18} aria-hidden /> Edit tags</button>
          </div>
          {tags.length > 0 && (
            <div className="kx-go" style={{ marginBottom: 26 }}>
              <Chips label="Filter by tag" options={tags.map((t) => ({ value: t.id, label: t.name, color: t.color }))} on={(id) => activeTags.includes(id)} onToggle={toggleTagFilter} />
              {activeTags.length > 0 && <button type="button" className="kx-textlink" onClick={clearTagFilter}>Clear</button>}
            </div>
          )}
          {!shown[view].length && <p className="vb-empty">{activeTags.length ? "Nothing with those tags here." : view === "videos" ? "No videos saved yet. Paste a YouTube or Instagram link to begin." : "No reflections yet. Write down the first one."}</p>}
          {view === "videos" ? <Videos videos={shown.videos} tags={tags} /> : <Thoughts thoughts={shown.thoughts} tags={tags} />}
        </>
      )}
      {sheet === "video" && <VideoSheet onClose={close} />}
      {sheet === "thought" && <ThoughtSheet onClose={close} />}
      {sheet === "tags" && <TagsSheet onClose={close} />}
    </KineticPage>
  );
}
