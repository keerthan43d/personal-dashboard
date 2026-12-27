"use client";
import { AnimatePresence, motion } from "framer-motion";
import { SUB_GOALS, SUB_GOAL_ORDER, YEAR, type SubGoalKey } from "@/lib/vision-board";
import { useVisionBoard } from "./store";
import { burstFrom } from "@/components/kinetic/fx";
import { SCENES } from "./scenes";

const LAST = 3;

function SubGoalCard({ id }: { id: SubGoalKey }) {
  const state = useVisionBoard((s) => s.subGoals[id]);
  const patch = useVisionBoard((s) => s.patchSubGoal);
  const { title, stages, done } = SUB_GOALS[id];
  const stage = state?.stage ?? 0;
  const Scene = SCENES[id];

  return (
    <article className="vb-card" data-done={stage === LAST}>
      <div className="vb-scene">
        <Scene />
        <AnimatePresence>
          {stage === LAST && (
            <motion.span
              className="vb-done"
              initial={{ scale: 4, rotate: 14, opacity: 0 }}
              animate={{ scale: 1, rotate: -9, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 18 }}
            >
              {done}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <div className="vb-card-head">
        <h3>{title}</h3>
        <label>
          <span className="sr-only">Target month for {title}</span>
          <input type="month" min={`${YEAR}-01`} max={`${YEAR}-12`} value={state?.month ?? ""} onChange={(e) => patch(id, { month: e.target.value })} />
        </label>
      </div>
      <div className="vb-stages" role="radiogroup" aria-label={`${title} stage`}>
        <motion.span className="vb-stage-fill" aria-hidden initial={false} animate={{ width: `${((stage + 1) / stages.length) * 100}%` }} transition={{ type: "spring", stiffness: 180, damping: 17 }} />
        {stages.map((s, i) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={i === stage}
            data-in={i <= stage}
            onClick={(e) => {
              patch(id, { stage: i });
              if (i > stage) burstFrom(e.currentTarget, ["#FFB21A", "#FF7DBE", "#7FE0F5", "#ffffff"], i === LAST ? 120 : 16, i === LAST ? 2 : 0.9);
            }}
          >
            {s}
          </button>
        ))}
      </div>
    </article>
  );
}

export function SubGoals() {
  return (
    <section aria-labelledby="vb-sub-title">
      <h2 id="vb-sub-title" className="vb-h">Sub goals</h2>
      <div className="vb-cards">{SUB_GOAL_ORDER.map((id) => <SubGoalCard key={id} id={id} />)}</div>
    </section>
  );
}
