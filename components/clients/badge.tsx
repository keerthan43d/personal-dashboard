"use client";
import { useEffect } from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "framer-motion";
import { Liquid } from "@/components/kinetic/parts";
import type { Client, Project, Task } from "@/lib/db/schemas";
import { hueOf, isOpen, progressOf } from "./work";

const SWING = { type: "spring", stiffness: 46, damping: 1.7, restDelta: 0.05 } as const;

/** A client as an ID badge on a strap. It swings when brushed, picked, or when a new badge jolts the rail. */
export function Badge({ client, projects, tasks, today, index, picked, isNew, jolt, onPick, ref }: {
  client: Client; projects: Project[]; tasks: Task[]; today: string; index: number; picked: boolean; isNew: boolean; jolt: number; onPick: () => void;
  ref?: React.Ref<HTMLLIElement>;
}) {
  const reduced = useReducedMotion();
  const rotate = useMotionValue(0);
  const hue = hueOf(client.id);
  const open = projects.filter(isOpen);
  const late = open.filter((p) => p.deadline && p.deadline < today).length;

  useEffect(() => {
    if (reduced) return;
    if (isNew) rotate.set(44);
    const move = animate(rotate, 0, { ...SWING, velocity: isNew ? 0 : (index % 2 ? 1 : -1) * (40 + (index % 3) * 18) });
    return () => move.stop();
  }, [jolt, isNew, index, rotate, reduced]);

  // Positive turns are clockwise, which carries a hanging badge to the left.
  const push = (e: React.PointerEvent, force: number) => {
    if (reduced || e.pointerType === "touch") return;
    const box = e.currentTarget.getBoundingClientRect();
    animate(rotate, 0, { ...SWING, velocity: e.clientX < box.left + box.width / 2 ? -force : force });
  };
  const pick = () => {
    if (!reduced) animate(rotate, 0, { ...SWING, velocity: index % 2 ? 130 : -130 });
    onPick();
  };

  return (
    <motion.li ref={ref} layout="position" className="bd-hang" initial="up" animate="hung" exit="cut">
      {/* The badge moves, not the list item, so the rail above it stays put. */}
      <motion.div variants={{
        up: isNew ? { y: -380 } : { y: -300, opacity: 0 },
        hung: { y: 0, opacity: 1, transition: { type: "spring", stiffness: 210, damping: 17, delay: isNew ? 0 : Math.min(index, 10) * 0.05 } },
        cut: { y: 620, rotate: index % 2 ? 50 : -50, opacity: 0, transition: { duration: 0.6, ease: [0.5, 0, 0.9, 0.5] } },
      }}>
      <div className="bd-sway" style={{ animationDuration: `${3.6 + (index % 4) * 0.55}s`, animationDelay: `${index * -0.7}s` }}>
        <motion.div className="bd" data-picked={picked} style={{ rotate, "--hue": hue.color } as never}>
          <span className="bd-strap" aria-hidden />
          <span className="bd-clip" aria-hidden />
          <button type="button" className="bd-card" style={{ background: hue.pale }} aria-expanded={picked}
            aria-label={`${client.name}, ${open.length ? `${open.length} open ${open.length === 1 ? "job" : "jobs"}` : "no open jobs"}${late ? `, ${late} late` : ""}`}
            onPointerEnter={(e) => push(e, 85)} onClick={pick}>
            <Liquid level={progressOf(open, tasks)} color={hue.color} />
            <span className="bd-slot" aria-hidden />
            <span className="bd-face" aria-hidden>{client.name.trim().charAt(0).toUpperCase()}</span>
            <b>{client.name}</b>
            <span className="bd-count" data-late={late > 0}>{late ? `${late} late` : open.length ? `${open.length} open` : "No jobs"}</span>
          </button>
        </motion.div>
      </div>
      </motion.div>
    </motion.li>
  );
}
