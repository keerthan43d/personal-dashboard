"use client";
import { useEffect, useState } from "react";
import { differenceInCalendarDays, format, isValid, parseISO } from "date-fns";
import { Pencil, Plus } from "lucide-react";
import { useOneProject } from "@/lib/hooks/use-one-project";
import { burstFrom, emitFx } from "@/components/kinetic/fx";
import { HUES, INK } from "@/components/kinetic/hues";
import { Rolling, Tick, Tile } from "@/components/kinetic/parts";
import { OneProjectDialog } from "./one-project-dialog";
import type { Milestone, OneProjectInput } from "@/lib/db/schemas";

export function OneProjectBanner({ today }: { today: string }) {
  const { project, loading, load, create, update } = useOneProject();
  const [open, setOpen] = useState(false);

  useEffect(() => { load(); }, [load]);

  async function save(data: OneProjectInput) {
    if (project) await update(project.id, data);
    else await create(data);
  }

  const steps = project?.milestones ?? [];
  const done = steps.filter((m) => m.done).length;
  const target = project?.targetDate ? parseISO(project.targetDate) : null;
  const days = target && isValid(target) ? differenceInCalendarDays(target, parseISO(today)) : null;

  function toggle(e: React.MouseEvent, step: Milestone) {
    if (!project) return;
    update(project.id, { milestones: steps.map((m) => (m.id === step.id ? { ...m, done: !m.done } : m)) });
    if (step.done) return;
    burstFrom(e.currentTarget, [HUES.pink.color, INK, "#ffffff"], 20, 1);
    if (done + 1 === steps.length) emitFx("hit", { title: "Shipped it", line: `${project.title}: every milestone done`, color: HUES.pink.color });
  }

  if (loading && !project) return <div className="vb-wide jn-wait" aria-hidden />;

  return (
    <>
      <Tile hue={HUES.pink} level={steps.length ? done / steps.length : 0} wide label="The one project">
        {!project ? (
          <button type="button" className="jn-set" onClick={() => setOpen(true)}>
            <Plus size={34} aria-hidden />
            <span><b>Set your one project</b>The single thing that matters most right now.</span>
          </button>
        ) : (
          <div className="jn-one">
            <div>
              <p>The one project</p>
              <h2>{project.title} <button type="button" className="vb-round" aria-label="Edit the one project" onClick={() => setOpen(true)}><Pencil size={18} /></button></h2>
              {project.description && <p>{project.description}</p>}
            </div>
            {days !== null && (
              <p className="jn-left">
                <Rolling text={String(Math.abs(days))} />
                <span>{Math.abs(days) === 1 ? "day" : "days"} {days < 0 ? "over" : "left"}<br />{format(target!, "d MMM yyyy")}</span>
              </p>
            )}
            {steps.length > 0 && (
              <ul className="jn-steps">
                {steps.map((m) => (
                  <li key={m.id} data-done={m.done}>
                    <Tick done={m.done} label={m.label} onClick={(e) => toggle(e, m)} />
                    <span>{m.label}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Tile>
      {open && <OneProjectDialog onClose={() => setOpen(false)} existing={project ?? undefined} onSave={save} />}
    </>
  );
}
