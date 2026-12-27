"use client";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { KineticPage, useToday } from "@/components/kinetic/page";
import { Pills, Rolling } from "@/components/kinetic/parts";
import { AddClient } from "@/components/clients/add-client";
import { Badge } from "@/components/clients/badge";
import { ClientPanel } from "@/components/clients/client-panel";
import { ArchivedClients, ClosedJobs, closedJobs } from "@/components/clients/finished";
import { DeleteClient } from "@/components/clients/delete-client";
import { ProjectDialog } from "@/components/clients/project-dialog";
import { isHere, isOpen } from "@/components/clients/work";
import { useClients } from "@/lib/hooks/use-clients";
import type { Client, Project } from "@/lib/db/schemas";
import "@/components/clients/clients.css";

type View = "clients" | "closed" | "archived";

export default function ClientsPage() {
  const { clients, projects, tasks, loadAll } = useClients();
  const today = useToday();
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [view, setView] = useState<View>("clients");
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [added, setAdded] = useState({ id: "", jolt: 0 });
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Client | null>(null);

  const load = useCallback(() => {
    loadAll().then(() => setState("ready"), (e) => { console.error("[Clients] load error:", e); setState("failed"); });
  }, [loadAll]);
  useEffect(load, [load]);

  const q = search.trim().toLowerCase();
  const hit = (...text: (string | undefined)[]) => !q || text.some((t) => t?.toLowerCase().includes(q));
  const of = (id: string) => projects.filter((p) => p.clientId === id);
  // Oldest first, so everyone keeps their place on the rail and new clients join at the end.
  const here = clients.filter(isHere).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const gone = clients.filter((c) => !isHere(c));
  const open = projects.filter((p) => isOpen(p) && here.some((c) => c.id === p.clientId));
  const closed = closedJobs(clients, projects);
  const shown = here.filter((c) => hit(c.name, c.company, ...open.filter((p) => p.clientId === c.id).map((p) => p.title)));
  const current = shown.find((c) => c.id === picked);
  const editingClient = clients.find((c) => c.id === editing?.clientId);

  function hang(id: string, isNew: boolean) {
    setView("clients");
    setSearch("");
    setPicked(id);
    if (isNew) setAdded((a) => ({ id, jolt: a.jolt + 1 }));
  }

  return (
    <KineticPage title="Clients">
      {state !== "ready" ? (
        <div className="vb-empty">
          <p>{state === "loading" ? "Getting your clients." : "Your clients didn't load. Check your connection."}</p>
          {state === "failed" && <button type="button" className="vb-btn vb-btn-light" style={{ marginTop: 14 }} onClick={() => { setState("loading"); load(); }}>Try again</button>}
        </div>
      ) : (
        <>
          <section className="cl-hero">
            <h1><Rolling text={String(open.length)} /> <span>{open.length === 1 ? "job open" : "jobs open"}</span></h1>
          </section>
          <AddClient onDone={hang} />

          <div className="cl-bar">
            <Pills label="Show" value={view} onChange={setView} options={[
              { value: "clients", label: "Clients", count: here.length },
              { value: "closed", label: "Closed jobs", count: closed.length },
              { value: "archived", label: "Archived", count: gone.length },
            ]} />
            <input type="search" className="vb-search" placeholder="Search clients and jobs" aria-label="Search clients and jobs" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>

          {view === "closed" && <ClosedJobs rows={closed.filter((r) => hit(r.client.name, r.client.company, r.project.title))} searching={!!q} />}
          {view === "archived" && <ArchivedClients clients={gone.filter((c) => hit(c.name, c.company))} projects={projects} searching={!!q} onDelete={setDeleting} />}
          {view === "clients" && (
            <>
              {shown.length > 0 && (
                <ul className="bd-rail" aria-label="Your clients">
                  <AnimatePresence mode="popLayout">
                    {shown.map((c, i) => (
                      <Badge key={c.id} client={c} projects={of(c.id)} tasks={tasks} today={today} index={i} picked={c.id === picked}
                        isNew={c.id === added.id} jolt={added.jolt} onPick={() => setPicked(c.id === picked ? null : c.id)} />
                    ))}
                  </AnimatePresence>
                </ul>
              )}
              {current && <ClientPanel key={current.id} client={current} projects={of(current.id)} tasks={tasks} today={today} onEdit={setEditing} onDelete={() => setDeleting(current)} onClose={() => setPicked(null)} />}
              {!shown.length && <p className="vb-empty">{q ? "No client or open job matches that search." : "No clients yet. Add your first one above."}</p>}
              {shown.length > 0 && !current && <p className="vb-empty">Tap a badge to add jobs and close them.</p>}
            </>
          )}
        </>
      )}
      {editing && editingClient && <ProjectDialog key={editing.id} client={editingClient} existing={editing} onClose={() => setEditing(null)} />}
      {deleting && <DeleteClient client={deleting} onClose={() => setDeleting(null)} />}
    </KineticPage>
  );
}
