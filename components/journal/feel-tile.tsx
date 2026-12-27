"use client";
/** Mood and energy in one tile: mood sets the colour, energy sets how full it is. */
import { motion } from "framer-motion";
import { burstFrom } from "@/components/kinetic/fx";
import { HUES, INK, type Hue } from "@/components/kinetic/hues";
import { Tile } from "@/components/kinetic/parts";
import { ENERGY_LABELS, MOOD_COLORS, MOOD_LABELS } from "@/lib/journal-constants";

const PALE: Record<number, string> = { 1: "#FFD3CA", 2: "#FFDFC2", 3: "#FFEDC0", 4: "#DDF3D0", 5: "#C4F0E3" };
const STEPS = [1, 2, 3, 4, 5];

/** Mouth curves from a frown to an open grin. All share one path shape so they morph. */
const MOUTH: Record<number, string> = {
  0: "M-24 22 Q0 22 24 22 Q0 22 -24 22Z",
  1: "M-24 32 Q0 8 24 32 Q0 12 -24 32Z",
  2: "M-22 27 Q0 17 22 27 Q0 20 -22 27Z",
  3: "M-22 22 Q0 23 22 22 Q0 26 -22 22Z",
  4: "M-26 16 Q0 26 26 16 Q0 40 -26 16Z",
  5: "M-30 10 Q0 14 30 10 Q0 58 -30 10Z",
};

export function Face({ mood = 0, energy = 0, size }: { mood?: number; energy?: number; size?: number }) {
  // Heavy eyelids when drained, wide open when wired.
  const lids = energy ? 0.25 + energy * 0.21 : 0.8;
  return (
    <svg className="jn-face" width={size} height={size} viewBox="-60 -60 120 120" aria-hidden
      style={{ "--bob": `${energy * 1.6}px`, "--beat": `${3.4 - energy * 0.45}s` } as React.CSSProperties}>
      <motion.circle r={56} initial={false} animate={{ fill: mood ? MOOD_COLORS[mood] : HUES.stone.color }} stroke={INK} strokeWidth={4} />
      <g className="jn-eyes">
        {[-19, 19].map((x) => (
          <motion.ellipse key={x} cx={x} cy={-10} rx={6.5} fill={INK} initial={false} animate={{ ry: 10.5 * lids }} transition={{ type: "spring", stiffness: 260, damping: 14 }} />
        ))}
      </g>
      <motion.path initial={false} animate={{ d: MOUTH[mood] }} transition={{ type: "spring", stiffness: 240, damping: 17 }} fill={INK} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    </svg>
  );
}

export function FeelTile({ mood, energy, onMood, onEnergy }: {
  mood?: number; energy?: number; onMood: (v: number) => void; onEnergy: (v: number) => void;
}) {
  const hue: Hue = mood ? { color: MOOD_COLORS[mood], pale: PALE[mood] } : HUES.stone;
  const title = mood && energy ? `${MOOD_LABELS[mood]}, ${ENERGY_LABELS[energy].toLowerCase()}`
    : mood ? MOOD_LABELS[mood] : energy ? ENERGY_LABELS[energy] : "How are you?";
  return (
    <Tile hue={hue} level={(energy ?? 0) / 5 * 0.96} label="Mood and energy">
      <div className="jn-feel">
        <Face mood={mood} energy={energy} />
        <h2 aria-live="polite">{title}</h2>
      </div>
      <div className="vb-form">
        <div className="vb-field" role="group" aria-label="Mood">
          <span>Mood</span>
          <div className="jn-moods">
            {STEPS.map((n) => (
              <button key={n} type="button" aria-pressed={mood === n}
                onClick={(e) => { onMood(mood === n ? 0 : n); if (mood !== n) burstFrom(e.currentTarget, [MOOD_COLORS[n], INK, "#ffffff"], 16, 0.9); }}>
                <Face mood={n} energy={3} />
                <span>{MOOD_LABELS[n]}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="vb-field" role="group" aria-label="Energy">
          <span>Energy</span>
          <div className="jn-energy">
            {STEPS.map((n) => (
              <button key={n} type="button" aria-pressed={energy === n} data-in={(energy ?? 0) >= n} onClick={() => onEnergy(energy === n ? 0 : n)}>
                <i style={{ height: `${20 + n * 16}%`, transitionDelay: `${n * 30}ms` }} />
                <span>{ENERGY_LABELS[n]}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </Tile>
  );
}
