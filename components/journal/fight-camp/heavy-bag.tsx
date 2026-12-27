"use client";
import { useEffect, useId, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "framer-motion";
import { burstFrom } from "@/components/kinetic/fx";
import { PARTY } from "@/components/kinetic/hues";

/** A heavy bag on a chain. Its filling is the boss's health; tap it to punch it. */
export function HeavyBag({ health = 1, hp, down }: { health?: number; hp?: number; down?: boolean }) {
  const clip = useId();
  const ref = useRef<HTMLButtonElement>(null);
  const rotate = useMotionValue(0);
  const reduced = useReducedMotion();
  const [seen, setSeen] = useState(hp);
  const [hit, setHit] = useState({ id: 0, damage: 0 });
  if (hp !== seen) {
    if (hp !== undefined && seen !== undefined && hp < seen) setHit({ id: hit.id + 1, damage: seen - hp });
    setSeen(hp);
  }

  function swing(velocity: number) {
    if (!reduced) animate(rotate, 0, { type: "spring", stiffness: 46, damping: 2.6, velocity });
  }
  // Logged work lands as a real blow.
  useEffect(() => {
    if (!hit.id) return;
    if (!reduced) animate(rotate, 0, { type: "spring", stiffness: 46, damping: 2.2, velocity: 420 });
    if (ref.current) burstFrom(ref.current, PARTY, 50, 1.7);
  }, [hit.id, reduced, rotate]);

  const top = 96 + (1 - health) * 210;
  return (
    <button ref={ref} type="button" className="fc-bag" aria-label="Punch the bag"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        // Pushed away from the side it was hit on. The bag hangs from the top, so left on screen is a positive turn.
        swing((e.clientX || r.right) > r.left + r.width / 2 ? 300 : -300);
        burstFrom(e.currentTarget, ["#ffffff", "#FFB21A", "#16121F"], 12, 0.9);
      }}>
      <motion.svg viewBox="0 0 220 330" style={{ rotate, transformOrigin: "50% 0%" }} aria-hidden>
        <defs><clipPath id={clip}><rect x="42" y="92" width="136" height="220" rx="38" /></clipPath></defs>
        <path d="M110 0V44M110 44L62 100M110 44L158 100" stroke="#16121F" strokeWidth="7" strokeLinecap="round" fill="none" strokeDasharray="2 11" />
        <circle cx="110" cy="44" r="9" fill="#16121F" />
        <g clipPath={`url(#${clip})`}>
          <rect x="42" y="92" width="136" height="220" fill="#3B3450" />
          <motion.rect x="42" width="136" height="230" fill="#FFB21A" initial={false} animate={{ y: top }} transition={{ type: "spring", stiffness: 60, damping: 9 }} />
          <rect x="42" y="236" width="136" height="20" fill="#16121F" />
          <rect x="42" y="92" width="136" height="16" fill="#16121F" />
        </g>
        {down ? (
          <path d="M72 146l22 22M94 146l-22 22M126 146l22 22M148 146l-22 22M88 212q22-20 44 0" stroke="#fff" strokeWidth="7" strokeLinecap="round" fill="none" />
        ) : (
          <>
            <circle cx="84" cy="160" r="17" fill="#fff" /><circle cx="136" cy="160" r="17" fill="#fff" />
            <circle cx="88" cy="163" r="7.5" fill="#16121F" /><circle cx="132" cy="163" r="7.5" fill="#16121F" />
            <path d="M62 136l36 13M158 136l-36 13" stroke="#16121F" strokeWidth="9" strokeLinecap="round" />
            <path d="M86 206h48" stroke="#fff" strokeWidth="13" strokeLinecap="round" />
            <path d="M98 200v12M110 200v12M122 200v12" stroke="#16121F" strokeWidth="3" />
          </>
        )}
        <rect x="42" y="92" width="136" height="220" rx="38" fill="none" stroke="#16121F" strokeWidth="7" />
      </motion.svg>
      {hit.id > 0 && (
        <motion.b key={hit.id} className="fc-damage" initial={{ opacity: 0, y: 30, scale: 0.4 }} animate={{ opacity: [0, 1, 1, 0], y: -90, scale: 1.3 }} transition={{ duration: 1.7 }} aria-hidden>
          −{hit.damage.toLocaleString("en-IN")}
        </motion.b>
      )}
    </button>
  );
}
