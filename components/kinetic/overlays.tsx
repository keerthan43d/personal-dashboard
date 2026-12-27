"use client";
/** Full-screen effects: particle bursts, and the takeover for big moments. */
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { emitFx, onFx } from "./fx";
import { PARTY } from "./hues";

type Bit = { x: number; y: number; vx: number; vy: number; r: number; spin: number; a: number; life: number; color: string; round: boolean };

export function BurstLayer() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    let bits: Bit[] = [];
    let raf = 0;

    const frame = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      bits = bits.filter((b) => b.life > 0 && b.y < canvas.height + 40);
      for (const b of bits) {
        b.vy += 0.32;
        b.vx *= 0.985;
        b.vy *= 0.985;
        b.x += b.vx;
        b.y += b.vy;
        b.a += b.spin;
        b.life -= 0.012;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.a);
        ctx.globalAlpha = Math.min(1, b.life * 2.5);
        ctx.fillStyle = b.color;
        if (b.round) {
          ctx.beginPath();
          ctx.arc(0, 0, b.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.scale(1, Math.cos(b.a * 1.7)); // tumbling paper
          ctx.fillRect(-b.r, -b.r * 0.6, b.r * 2, b.r * 1.2);
        }
        ctx.restore();
      }
      raf = bits.length ? requestAnimationFrame(frame) : 0;
      if (!raf) ctx.clearRect(0, 0, canvas.width, canvas.height);
    };

    const off = onFx("burst", ({ x, y, colors, count, power }) => {
      if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = (3 + Math.random() * 7) * power;
        bits.push({
          x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4 * power,
          r: 3 + Math.random() * 4 * power, spin: (Math.random() - 0.5) * 0.35, a: a * 3,
          life: 0.7 + Math.random() * 0.6 * power, color: colors[i % colors.length], round: i % 3 === 0,
        });
      }
      if (!raf) raf = requestAnimationFrame(frame);
    });
    return () => { off(); cancelAnimationFrame(raf); };
  }, [reduced]);

  return <canvas ref={ref} className="vb-bursts" aria-hidden />;
}

export function Takeover() {
  const [hit, setHit] = useState<{ title: string; line: string; color: string } | null>(null);

  useEffect(() => onFx("hit", setHit), []);

  useEffect(() => {
    if (!hit) return;
    const shots = [350, 700, 1100].map((ms, i) =>
      setTimeout(() => emitFx("burst", {
        x: window.innerWidth * [0.5, 0.25, 0.75][i], y: window.innerHeight * 0.45,
        colors: PARTY, count: 90, power: 2,
      }), ms));
    const done = setTimeout(() => setHit(null), 3400);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setHit(null);
    window.addEventListener("keydown", esc);
    return () => { shots.forEach(clearTimeout); clearTimeout(done); window.removeEventListener("keydown", esc); };
  }, [hit]);

  return (
    <AnimatePresence>
      {hit && (
        <motion.div
          key={hit.title + hit.line}
          className="vb-hit"
          role="status"
          onClick={() => setHit(null)}
          style={{ background: hit.color }}
          initial={{ clipPath: "circle(0% at 50% 60%)" }}
          animate={{ clipPath: "circle(120% at 50% 60%)" }}
          exit={{ clipPath: "circle(0% at 50% 40%)" }}
          transition={{ duration: 0.7, ease: [0.7, 0, 0.2, 1] }}
        >
          <motion.p
            className="vb-hit-num"
            initial={{ scale: 2.4, rotate: -7, opacity: 0 }}
            animate={{ scale: 1, rotate: -3, opacity: 1 }}
            transition={{ delay: 0.3, type: "spring", stiffness: 260, damping: 15 }}
          >
            {hit.title}
          </motion.p>
          <motion.p
            className="vb-hit-name"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.55, type: "spring", stiffness: 200, damping: 18 }}
          >
            {hit.line}
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
