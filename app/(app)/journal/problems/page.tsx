"use client";
import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import { Pencil, Plus } from "lucide-react";
import { ProblemDialog } from "@/components/journal/problem-dialog";
import { attempt } from "@/components/kinetic/actions";
import { HUES } from "@/components/kinetic/hues";
import { Back, Chips, Hero, Loading, type LoadState } from "@/components/kinetic/layout";
import { KineticPage, useToday } from "@/components/kinetic/page";
import { ConfirmDelete, Pills, Rolling } from "@/components/kinetic/parts";
import { useJournal } from "@/lib/hooks/use-journal";
import type { ProblemLog } from "@/lib/db/schemas";

type View = "all" | "open" | "solved";

export default function ProblemsPage() {
  const today = useToday();
  const { problems, loadProblems, addProblem, editProblem, removeProblem } = useJournal();
  const [state, setState] = useState<LoadState>("loading");
  const [search, setSearch] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [view, setView] = useState<View>("all");
  const [dialog, setDialog] = useState<{ problem?: ProblemLog } | null>(null);

  useEffect(() => {
    if (state === "loading") loadProblems().then(() => setState("ready"), (e) => { console.error("[Problems] load error:", e); setState("failed"); });
  }, [state, loadProblems]);

  const tags = [...new Set(problems.flatMap((p) => p.tags))].sort();
  const q = search.trim().toLowerCase();
  const found = problems.filter((p) => (!tag || p.tags.includes(tag)) &&
    (!q || [p.title, p.whatTheProblemWas, p.context, p.whatDidntWork, p.whatSolvedIt, p.whyItWorked, ...p.tags].some((t) => t?.toLowerCase().includes(q))));
  const solved = found.filter((p) => p.whatSolvedIt);
  const shown = view === "all" ? found : view === "solved" ? solved : found.filter((p) => !p.whatSolvedIt);

  return (
    <KineticPage title="Journal" subtitle="Problem log">
      <Back href="/journal">Journal</Back>
      <Hero sub="What went wrong, and what fixed it." actions={state === "ready" && <button type="button" className="vb-btn vb-btn-light" onClick={() => setDialog({})}><Plus size={20} aria-hidden /> Log a problem</button>}>
        <Rolling text={String(problems.filter((p) => p.whatSolvedIt).length)} /> <span>{problems.filter((p) => p.whatSolvedIt).length === 1 ? "problem solved" : "problems solved"}</span>
      </Hero>
      <Loading state={state} what="your problem log" onRetry={() => setState("loading")} />
      {state === "ready" && (
        <>
          <div className="kx-bar">
            <Pills label="Show" value={view} onChange={setView} color={view === "open" ? HUES.coral.color : view === "solved" ? HUES.green.color : undefined} options={[
              { value: "all", label: "All", count: found.length }, { value: "open", label: "Not solved", count: found.length - solved.length }, { value: "solved", label: "Solved", count: solved.length }]} />
            <input type="search" className="vb-search" aria-label="Search problems" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {tags.length > 0 && <div style={{ marginBottom: 24 }}><Chips label="Tags" options={tags.map((t) => ({ value: t, label: t }))} on={(t) => tag === t} onToggle={(t) => setTag(tag === t ? null : t)} /></div>}
          {!shown.length && <p className="vb-empty">{problems.length ? "No problems match." : "Nothing logged yet. The next time something breaks, write down the fix here."}</p>}
          <div className="kx-cards">
            {shown.map((p, i) => (
              <article key={p.id} className="kx-card" style={{ background: p.whatSolvedIt ? HUES.green.pale : HUES.coral.pale, animationDelay: `${Math.min(i, 16) * 40}ms` }}>
                <div className="kx-meta"><span className="kx-badge" style={{ background: p.whatSolvedIt ? HUES.green.color : HUES.coral.color }}>{p.whatSolvedIt ? "Solved" : "Not solved"}</span>{p.context}</div>
                <h3>{p.title}</h3>
                {p.whatTheProblemWas && <p>{p.whatTheProblemWas}</p>}
                {p.whatDidntWork && <p><b>Didn&apos;t work:</b> {p.whatDidntWork}</p>}
                {p.whatSolvedIt && <p><b>Fix:</b> {p.whatSolvedIt}</p>}
                {p.whyItWorked && <p><b>Why:</b> {p.whyItWorked}</p>}
                {p.tags.length > 0 && <div className="kx-tags">{p.tags.map((t) => <span key={t}>{t}</span>)}</div>}
                <footer>
                  <small>{format(parseISO(p.entryDate), "d MMM yyyy")}</small>
                  <button type="button" className="vb-round" aria-label={`Edit ${p.title}`} title="Edit" onClick={() => setDialog({ problem: p })}><Pencil size={16} /></button>
                  <ConfirmDelete label={`Delete ${p.title}`} onConfirm={() => void attempt(() => removeProblem(p.id))} />
                </footer>
              </article>
            ))}
          </div>
        </>
      )}
      {dialog && <ProblemDialog open onClose={() => setDialog(null)} entryDate={dialog.problem?.entryDate ?? today} existing={dialog.problem} suggestions={tags}
        onSave={async (data) => { if (dialog.problem) await editProblem(dialog.problem.id, data); else await addProblem(data); }} />}
    </KineticPage>
  );
}
