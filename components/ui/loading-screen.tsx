"use client";
import { useEffect, useState } from "react";
import { anek } from "@/components/kinetic/font";
import { HUES } from "@/components/kinetic/hues";
import "./loading-screen.css";

const COLOURS = [HUES.marigold, HUES.coral, HUES.pink, HUES.violet, HUES.sky, HUES.green].map((h) => h.color);
const WORDS = ["Command", "Chamber"];
const LENGTH = 3900; // keep in step with ld-root in the CSS

// Fixed numbers, not random ones, so the server and the browser draw the same thing.
const sparks = (n: number, spin: number) => Array.from({ length: n }, (_, i) => ({
  "--a": `${(i * 360) / n + ((i * 37) % 11) + spin}deg`,
  "--far": `${34 + ((i * 29) % 46)}vmax`,
  "--size": `${10 + ((i * 7) % 5) * 5}px`,
  "--late": `${((i * 13) % 9) * 0.012}s`,
}) as React.CSSProperties);
const FIRST = sparks(34, 0);
const LAST = sparks(26, 7);

/** The intro. It is all CSS, so it plays while the app's code is still loading. Click or press any key to skip. */
export function LoadingScreen() {
  const [stage, setStage] = useState<"play" | "skip" | "done">("play");

  useEffect(() => {
    const skip = () => setStage((s) => (s === "play" ? "skip" : s));
    const end = setTimeout(() => setStage("done"), LENGTH);
    window.addEventListener("keydown", skip);
    return () => { clearTimeout(end); window.removeEventListener("keydown", skip); };
  }, []);
  useEffect(() => {
    if (stage !== "skip") return;
    const t = setTimeout(() => setStage("done"), 220);
    return () => clearTimeout(t);
  }, [stage]);

  if (stage === "done") return null;
  return (
    <div className={`ld ${anek.className}`} data-stage={stage} aria-hidden onClick={() => setStage("skip")}>
      {[0, 1, 2].map((i) => <i key={i} className="ld-ring" style={{ "--i": i, borderColor: COLOURS[i * 2] } as React.CSSProperties} />)}
      <i className="ld-ball" />
      {FIRST.map((s, i) => <i key={i} className="ld-spark" data-shape={i % 3} style={{ ...s, background: COLOURS[i % 6] }} />)}
      {COLOURS.map((c, i) => <i key={c} className="ld-seed" style={{ "--i": i, "--way": i % 2 ? -1 : 1, background: c } as React.CSSProperties} />)}
      {COLOURS.map((c, i) => <i key={c} className="ld-col" style={{ "--i": i, "--way": i % 2 ? -1 : 1, "--off": Math.abs(i - 2.5) - 0.5, background: c } as React.CSSProperties} />)}
      <div className="ld-name">
        {WORDS.map((word, row) => (
          <div key={word}>
            {[...word].map((ch, i) => (
              <span key={i} className="ld-hit" style={{ "--n": row * 3 + i, "--i": i, "--way": row ? 1 : -1, "--tilt": `${((i * 5 + row * 3) % 7) * 12 - 36}deg` } as React.CSSProperties}><b>{ch}</b></span>
            ))}
          </div>
        ))}
      </div>
      {LAST.map((s, i) => <i key={i} className="ld-spark ld-spark-last" data-shape={i % 3} style={{ ...s, background: i % 2 ? "#fff" : COLOURS[i % 6] }} />)}
    </div>
  );
}
