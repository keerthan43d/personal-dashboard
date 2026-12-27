"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { addDays, format, parseISO } from "date-fns";
import { KineticPage, useToday } from "@/components/kinetic/page";
import { Hero, Loading, type LoadState } from "@/components/kinetic/layout";
import { Rolling, Tile, TileHead } from "@/components/kinetic/parts";
import { HUES, type Hue } from "@/components/kinetic/hues";
import { dueText, isHere, isOpen, toCollect } from "@/components/clients/work";
import { Cover } from "@/components/media/cover";
import { repo } from "@/lib/db";
import { taskProgress } from "@/lib/utils/format";
import type { Book, Client, Movie, Project, Task } from "@/lib/db/schemas";
import "@/components/media/media.css";
import "@/components/dashboard/dashboard.css";

type Data = { clients: Client[]; projects: Project[]; tasks: Task[]; books: Book[]; movies: Movie[] };

const iso = (d: Date) => format(d, "yyyy-MM-dd");
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export default function DashboardPage() {
  const today = useToday();
  const [data, setData] = useState<Data | null>(null);
  const [state, setState] = useState<LoadState>("loading");

  useEffect(() => {
    if (state !== "loading") return;
    Promise.all([repo.listClients(), repo.listProjects(), repo.listTasks(), repo.listBooks(), repo.listMovies()]).then(
      ([clients, projects, tasks, books, movies]) => { setData({ clients, projects, tasks, books, movies }); setState("ready"); },
      (e) => { console.error("[Dashboard] load error:", e); setState("failed"); },
    );
  }, [state]);

  const now = parseISO(today);
  return (
    <KineticPage title="Dashboard">
      <Hero sub={data ? <Summary data={data} today={today} /> : format(now, "d MMMM yyyy")}><span>{format(now, "EEEE")}</span></Hero>
      {data ? <Board data={data} today={today} /> : <Loading state={state} what="your dashboard" onRetry={() => setState("loading")} />}
    </KineticPage>
  );
}

/** Work that is still open, for clients who aren't archived. */
function openWork({ clients, projects, tasks }: Data) {
  const current = clients.filter(isHere);
  const jobs = projects.filter((p) => isOpen(p) && current.some((c) => c.id === p.clientId));
  const steps = tasks.filter((t) => (t.projectId ? jobs.some((p) => p.id === t.projectId) : current.some((c) => c.id === t.clientId)));
  return { current, jobs, steps, todo: steps.filter((t) => !t.done) };
}

function Summary({ data, today }: { data: Data; today: string }) {
  const { jobs, todo } = openWork(data);
  const late = jobs.filter((p) => p.deadline && p.deadline < today).length;
  return <>{format(parseISO(today), "d MMMM yyyy")}. {todo.length ? count(todo.length, "open task") : "No open tasks"}{late ? `, and ${count(late, "job is", "jobs are")} late.` : ". Nothing is late."}</>;
}

function Board({ data, today }: { data: Data; today: string }) {
  const { clients, projects } = data;
  const { current, jobs, steps, todo } = openWork(data);
  const busy = current.filter((c) => jobs.some((p) => p.clientId === c.id)).length;
  const nameOf = (id: string) => clients.find((c) => c.id === id)?.name;

  const collect = toCollect(projects, clients);
  const priced = projects.filter((p) => p.paymentAmount);
  const horizon = iso(addDays(parseISO(today), 7));
  const due = jobs.filter((p) => p.deadline && p.deadline <= horizon).sort((a, b) => a.deadline!.localeCompare(b.deadline!));

  const books = data.books.filter((b) => b.status === "finished" || b.status === "reading")
    .sort((a, b) => (b.finishedAt ?? b.createdAt).localeCompare(a.finishedAt ?? a.createdAt)).slice(0, 4);
  const films = data.movies.filter((m) => m.status === "watched")
    .sort((a, b) => (b.watchedAt ?? b.createdAt).localeCompare(a.watchedAt ?? a.createdAt)).slice(0, 4);

  return (
    <>
      <div className="da-now">
        <Figure hue={HUES.marigold} title="Clients" level={current.length ? busy / current.length : 0} note={busy ? `${busy} with open jobs` : "no open jobs"}><Rolling text={String(current.length)} /></Figure>
        <Figure hue={HUES.sky} title="Open jobs" level={steps.length ? 1 - todo.length / steps.length : 0} note={steps.length ? `${steps.length - todo.length} of ${steps.length} steps done` : "no steps added"}><Rolling text={String(jobs.length)} /></Figure>
        <Figure hue={HUES.pink} title="Still to be paid" level={priced.length ? priced.filter((p) => p.paymentStatus === "paid").length / priced.length : 0} note={priced.length ? `${priced.filter((p) => p.paymentStatus === "paid").length} of ${priced.length} jobs paid` : "no prices added"}>{collect || "Nothing"}</Figure>
      </div>

      <div className="vb-grid da-grid">
        <Tile hue={HUES.coral} level={jobs.length ? due.length / jobs.length : 0} label="Due soon">
          <TileHead title="Due soon"><p>next 7 days</p></TileHead>
          {due.length ? (
            <ul className="da-list">
              {due.slice(0, 5).map((p) => {
                const d = dueText(p.deadline!, today);
                return <li key={p.id}><Link href={`/clients/${p.clientId}`}><span><b>{p.title}</b><small>{nameOf(p.clientId)}</small></span><em data-late={d.late}>{d.text}</em></Link></li>;
              })}
            </ul>
          ) : <p className="da-none">Nothing is due this week.</p>}
          {due.length > 5 && <p className="da-more">{due.length - 5} more in Clients</p>}
        </Tile>

        <Tile hue={HUES.marigold} level={steps.length ? 1 - todo.length / steps.length : 0} label="Open tasks">
          <TileHead title="Open tasks"><p>{todo.length} to do</p></TileHead>
          {todo.length ? (
            <ul className="da-list">
              {todo.slice(0, 5).map((t) => <li key={t.id}><Link href={`/clients/${t.clientId}`}><span><b>{t.title}</b><small>{[projects.find((p) => p.id === t.projectId)?.title, nameOf(t.clientId)].filter(Boolean).join(", ")}</small></span></Link></li>)}
            </ul>
          ) : <p className="da-none">Every task is done.</p>}
          {todo.length > 5 && <p className="da-more">{todo.length - 5} more in Clients</p>}
        </Tile>

        <Tile hue={HUES.violet} level={projects.length ? 1 - jobs.length / projects.length : 0} label="Jobs in progress" wide>
          <TileHead title="In progress"><p>{count(jobs.length, "job")}</p></TileHead>
          {jobs.length ? (
            <ul className="da-list">
              {jobs.slice(0, 5).map((p) => {
                const own = steps.filter((t) => t.projectId === p.id);
                const pct = taskProgress(own.length, own.filter((t) => t.done).length);
                return (
                  <li key={p.id}><Link href={`/clients/${p.clientId}`}>
                    <span><b>{p.title}</b><small>{nameOf(p.clientId)}</small>{own.length > 0 && <span className="da-bar"><i style={{ width: `${pct}%` }} /></span>}</span>
                    <em>{own.length ? `${pct}%` : "no steps"}</em>
                  </Link></li>
                );
              })}
            </ul>
          ) : <p className="da-none">No open jobs. Add the next one in Clients.</p>}
          {jobs.length > 5 && <p className="da-more">{jobs.length - 5} more in Clients</p>}
        </Tile>
      </div>

      <Shelf title="Reading" href="/books" all="Library" empty="No books yet.">
        {books.map((b) => <Link key={b.id} href={`/books/${b.id}`}><Cover shape="book" item={{ title: b.title, by: b.author, image: b.coverUrl, takeaways: b.takeaways }} /><b>{b.title}</b><small>{b.status === "reading" ? "Reading now" : b.rating ? `${b.rating} out of 5` : "Finished"}</small></Link>)}
      </Shelf>
      <Shelf title="Watched lately" href="/movies" all="Visions" empty="No films watched yet.">
        {films.map((m) => <Link key={m.id} href={`/movies/${m.id}`}><Cover shape="film" item={{ title: m.title, by: m.director, image: m.posterUrl }} /><b>{m.title}</b><small>{m.rating ? `${m.rating} out of 10` : m.year}</small></Link>)}
      </Shelf>
    </>
  );
}

function Figure({ hue, title, level, note, children }: { hue: Hue; title: string; level: number; note: string; children: React.ReactNode }) {
  return (
    <Link href="/clients" className="vb-tile-link">
      <Tile hue={hue} level={level * 0.94} label={title}>
        <TileHead title={title} />
        <div className="vb-big">{children}</div>
        <p>{note}</p>
      </Tile>
    </Link>
  );
}

function Shelf({ title, href, all, empty, children }: { title: string; href: string; all: string; empty: string; children: React.ReactNode[] }) {
  return (
    <section>
      <div className="kx-bar" style={{ marginTop: 64 }}><h2 className="vb-h">{title}</h2><Link href={href} className="kx-textlink">Open {all}</Link></div>
      {children.length ? <div className="da-shelf">{children}</div> : <p className="vb-empty">{empty}</p>}
    </section>
  );
}
