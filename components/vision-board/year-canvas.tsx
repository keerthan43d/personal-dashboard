"use client";
/**
 * "2027" written with 365 dots, one per day, in calendar order along the pen
 * stroke. A logged day turns into a pie of the goals that moved that day.
 */
import { useEffect, useRef, useState } from "react";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { useReducedMotion } from "framer-motion";
import { GOALS, GOAL_ORDER, YEAR, countBits, shiftDay } from "@/lib/vision-board";
import { onFx } from "@/components/kinetic/fx";

const DAYS = 365;
const ROWS = 3;
const PITCH = 11.2; // distance between dots, in glyph units
const GLYPH_W = 100;
const GLYPH_H = 160;
const GAP = 20;
const TWO = "M12 12 H64 Q88 12 88 36 V56 Q88 80 64 80 H36 Q12 80 12 104 V124 Q12 148 36 148 H88";
const ZERO = "M36 12 H64 Q88 12 88 36 V124 Q88 148 64 148 H36 Q12 148 12 124 V36 Q12 12 36 12";
const SEVEN = "M12 12 H72 C88 12 90 24 85 38 L46 148";
const GLYPHS = [TWO, ZERO, TWO, SEVEN];
const BOARD_W = GLYPHS.length * GLYPH_W + (GLYPHS.length - 1) * GAP;

type Dot = { hx: number; hy: number; x: number; y: number; vx: number; vy: number; heat: number };
type Wave = { x: number; y: number; start: number; power: number };

/** Dot positions in glyph units, in day order. */
function layout(): { x: number; y: number }[] {
  const strokes = GLYPHS.map((d) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", "path");
    el.setAttribute("d", d);
    return { el, len: el.getTotalLength() };
  });
  const columns = Math.ceil(DAYS / ROWS);
  const total = strokes.reduce((n, s) => n + s.len, 0);
  const out: { x: number; y: number }[] = [];
  let used = 0;
  strokes.forEach(({ el, len }, g) => {
    const n = g === strokes.length - 1 ? columns - used : Math.round((len / total) * columns);
    used += n;
    for (let c = 0; c < n; c++) {
      const t = ((c + 0.5) / n) * len;
      const p = el.getPointAtLength(t);
      const a = el.getPointAtLength(Math.max(0, t - 0.5));
      const b = el.getPointAtLength(Math.min(len, t + 0.5));
      const m = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      for (let r = 0; r < ROWS && out.length < DAYS; r++) {
        const o = (r - (ROWS - 1) / 2) * PITCH;
        out.push({ x: g * (GLYPH_W + GAP) + p.x - ((b.y - a.y) / m) * o, y: p.y + ((b.x - a.x) / m) * o });
      }
    }
  });
  return out;
}

const dateAt = (i: number) => shiftDay(`${YEAR}-01-01`, i);
const indexOf = (date: string) => differenceInCalendarDays(parseISO(date), parseISO(`${YEAR}-01-01`));

type Props = {
  /** Goal mask for each day of the year. */
  masks: number[];
  today: string;
  selected: string;
  onPick: (date: string) => void;
};

export function YearCanvas({ masks, today, selected, onPick }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const live = useRef({ masks, today: indexOf(today), selected: indexOf(selected) });
  const redraw = useRef<() => void>(() => {});
  const dots = useRef<Dot[]>([]);
  const [hover, setHover] = useState<{ i: number; x: number; y: number } | null>(null);

  useEffect(() => {
    live.current = { masks, today: indexOf(today), selected: indexOf(selected) };
    redraw.current();
  }, [masks, today, selected]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const unit = layout();
    const pointer = { x: -9999, y: -9999 };
    const waves: Wave[] = [];
    const sprites = new Map<number, HTMLCanvasElement>();
    let radius = 6;
    let dpr = 1;
    let raf = 0;
    let visible = true;
    let last = 0;
    const born = performance.now();

    const sprite = (mask: number) => {
      const known = sprites.get(mask);
      if (known) return known;
      const size = Math.ceil(radius * 3 * dpr);
      const c = document.createElement("canvas");
      c.width = c.height = size * 2;
      const g = c.getContext("2d")!;
      g.translate(size, size);
      const step = (Math.PI * 2) / GOAL_ORDER.length;
      GOAL_ORDER.forEach((goal, i) => {
        g.beginPath();
        g.moveTo(0, 0);
        g.arc(0, 0, size * 0.96, i * step - Math.PI / 2, (i + 1) * step - Math.PI / 2);
        g.fillStyle = mask & (1 << i) ? GOALS[goal].color : "#34323F";
        g.fill();
      });
      sprites.set(mask, c);
      return c;
    };

    const resize = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      const scale = Math.min((w - 24) / BOARD_W, (h - 24) / GLYPH_H);
      const ox = (w - BOARD_W * scale) / 2;
      const oy = (h - GLYPH_H * scale) / 2;
      radius = PITCH * scale * 0.43;
      sprites.clear();
      const first = dots.current.length === 0;
      dots.current = unit.map((p, i) => {
        const hx = ox + p.x * scale;
        const hy = oy + p.y * scale;
        const old = dots.current[i];
        if (old) return { ...old, hx, hy, ...(reduced ? { x: hx, y: hy } : {}) };
        const a = i * 2.39996; // golden angle: an even cloud, no clumps
        const far = Math.max(w, h) * (0.3 + (i % 17) / 24);
        return first && !reduced
          ? { hx, hy, x: w / 2 + Math.cos(a) * far, y: h / 2 + Math.sin(a) * far, vx: 0, vy: 0, heat: 0 }
          : { hx, hy, x: hx, y: hy, vx: 0, vy: 0, heat: 0 };
      });
      redraw.current();
    };

    const draw = (now: number) => {
      const { masks: m, today: t, selected: sel } = live.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      // A glint runs along the stroke, from January to December.
      const glint = ((now - born) / 9) % (DAYS + 260);
      dots.current.forEach((d, i) => {
        const mask = m[i] ?? 0;
        if (mask) {
          const r = radius * (0.95 + countBits(mask) * 0.055) * (1 + d.heat * 0.7);
          ctx.drawImage(sprite(mask), d.x - r, d.y - r, r * 2, r * 2);
        } else {
          const near = reduced ? 0 : Math.exp(-(((i - glint) / 14) ** 2));
          ctx.beginPath();
          ctx.arc(d.x, d.y, radius * (0.62 + near * 0.3 + d.heat * 0.5), 0, Math.PI * 2);
          if (i < t) {
            // Past day with nothing logged: an empty ring.
            ctx.strokeStyle = "rgba(255,255,255,.34)";
            ctx.lineWidth = 1.2;
            ctx.stroke();
          } else {
            ctx.fillStyle = `rgba(255,255,255,${0.3 + near * 0.6 + d.heat * 0.5})`;
            ctx.fill();
          }
        }
        if (i === t) {
          const beat = reduced ? 0.3 : (now % 1800) / 1800;
          ctx.beginPath();
          ctx.arc(d.x, d.y, radius * (1.3 + beat * 2.2), 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255,255,255,${1 - beat})`;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        if (i === sel) {
          ctx.beginPath();
          ctx.arc(d.x, d.y, radius * 1.5, 0, Math.PI * 2);
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      });
    };

    const step = (now: number) => {
      const dt = Math.min(2, (now - (last || now)) / 16.67);
      last = now;
      for (let w = waves.length - 1; w >= 0; w--) if (now - waves[w].start > 2200) waves.splice(w, 1);
      dots.current.forEach((d, i) => {
        // Dots leave the cloud in day order, so the year writes itself.
        if (now - born < 250 + i * 3.2) {
          d.x += Math.cos(i + now / 700) * 0.4 * dt;
          d.y += Math.sin(i + now / 700) * 0.4 * dt;
          return;
        }
        const drift = Math.sin(now / 900 + i * 0.06) * radius * 0.16;
        let ax = (d.hx - d.x) * 0.045;
        let ay = (d.hy + drift - d.y) * 0.045;
        const px = d.x - pointer.x;
        const py = d.y - pointer.y;
        const pd = Math.hypot(px, py) || 1;
        const reach = radius * 9;
        if (pd < reach && pd > radius * 1.6) {
          const f = (1 - pd / reach) ** 2 * 1.5;
          ax += (px / pd) * f;
          ay += (py / pd) * f;
        }
        for (const w of waves) {
          if (now < w.start) continue;
          const wx = d.x - w.x;
          const wy = d.y - w.y;
          const wd = Math.hypot(wx, wy) || 1;
          const front = (now - w.start) * 0.62;
          const f = Math.exp(-(((wd - front) / 34) ** 2)) * w.power;
          ax += (wx / wd) * f * 1.5;
          ay += (wy / wd) * f * 1.5;
          d.heat = Math.min(1, d.heat + f * 0.16 * dt);
        }
        const drag = 0.84 ** dt;
        d.vx = (d.vx + ax * dt) * drag;
        d.vy = (d.vy + ay * dt) * drag;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.heat *= 0.94 ** dt;
      });
      draw(now);
      raf = visible ? requestAnimationFrame(step) : 0;
    };

    redraw.current = reduced ? () => draw(performance.now()) : () => {};
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf && !reduced) {
        last = 0;
        raf = requestAnimationFrame(step);
      }
    });
    io.observe(canvas);

    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
    };
    const leave = () => { pointer.x = pointer.y = -9999; };
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", leave);

    const off = onFx("moved", ({ date, full }) => {
      // Days outside 2027 have no dot, so their wave starts at 1 January.
      const d = dots.current[Math.max(0, Math.min(DAYS - 1, indexOf(date)))];
      if (!d || reduced) return;
      const now = performance.now();
      for (let i = 0; i < (full ? 4 : 1); i++) {
        waves.push({ x: d.hx, y: d.hy, start: now + i * 260, power: full ? 1.8 : 1.1 });
      }
    });

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
      off();
      redraw.current = () => {};
    };
  }, [reduced]);

  function dotUnder(e: React.MouseEvent) {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    let best = -1;
    let bestD = 18;
    dots.current.forEach((d, i) => {
      const dist = Math.hypot(d.x - x, d.y - y);
      if (dist < bestD) { best = i; bestD = dist; }
    });
    return best < 0 ? null : { i: best, x: dots.current[best].x, y: dots.current[best].y };
  }

  const hoverDate = hover && dateAt(hover.i);
  const lit = masks.filter(Boolean).length;
  return (
    <div className="vb-year">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`The year ${YEAR} drawn as 365 dots, one per day. ${lit} days logged.`}
        style={{ cursor: hoverDate && hoverDate <= today ? "pointer" : "default" }}
        onPointerMove={(e) => setHover(dotUnder(e))}
        onPointerLeave={() => setHover(null)}
        onClick={(e) => {
          const d = dotUnder(e);
          if (d && dateAt(d.i) <= today) onPick(dateAt(d.i));
        }}
      />
      {hover && hoverDate && (
        <div className="vb-tip" style={{ left: hover.x, top: hover.y }}>
          <strong>{format(parseISO(hoverDate), "EEE d MMM")}</strong>
          <span>
            {hoverDate > today
              ? `in ${differenceInCalendarDays(parseISO(hoverDate), parseISO(today))} days`
              : `${countBits(masks[hover.i] ?? 0)} of 6 goals moved`}
          </span>
        </div>
      )}
    </div>
  );
}
