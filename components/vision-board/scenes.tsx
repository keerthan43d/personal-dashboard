/** Illustrated scenes for the sub goals. Motion lives in vision-board.css. */
import type { SubGoalKey } from "@/lib/vision-board";

const frame = { viewBox: "0 0 540 300", preserveAspectRatio: "xMidYMid slice", "aria-hidden": true } as const;

function Thailand() {
  return (
    <svg {...frame}>
      <rect width="540" height="300" fill="#FF8F5A" />
      <circle className="s-sun" cx="330" cy="150" r="78" fill="#FFE38A" />
      <g className="s-cloud" fill="#FFB98C"><rect x="40" y="58" width="150" height="16" rx="8" /><rect x="80" y="42" width="80" height="16" rx="8" /></g>
      <path d="M0 215 V150 Q12 96 40 92 Q62 88 70 124 Q80 74 112 70 Q142 70 146 128 Q156 160 160 215Z" fill="#0E6B66" />
      <path d="M52 215 Q56 150 70 124 Q92 150 96 215Z" fill="#0A524F" />
      <path d="M418 215 Q420 120 446 104 Q474 92 484 132 Q500 112 540 120 V215Z" fill="#13807A" />
      <rect y="206" width="540" height="94" fill="#12A5A0" />
      <rect className="s-glare" x="286" y="214" width="88" height="6" rx="3" fill="#FFE38A" />
      <rect className="s-glare s-late" x="302" y="228" width="58" height="5" rx="2.5" fill="#FFE38A" />
      <g className="s-boat">
        <path d="M150 226 Q250 250 352 228 Q380 220 398 176 Q392 236 352 252 H196 Q164 250 150 226Z" fill="#5B2A1C" />
        <path d="M160 232 Q250 254 356 232 L352 240 Q250 260 168 240Z" fill="#FFC93C" />
        <path d="M206 206 Q256 186 314 204 L308 210 Q256 196 212 212Z" fill="#E9443E" />
        <path d="M216 210 V236 M304 208 V238" stroke="#5B2A1C" strokeWidth="4" />
        <g className="s-ribbon"><path d="M390 196 q-16 14 -8 34" stroke="#FF4F9A" strokeWidth="6" fill="none" /><path d="M392 192 q-24 10 -20 34" stroke="#FFE38A" strokeWidth="5" fill="none" /></g>
      </g>
      <path className="s-sea" d="M-120 262 q30 -16 60 0 t60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 V300 H-120Z" fill="#0C8C88" />
      <path className="s-sea s-sea2" d="M-120 280 q30 -14 60 0 t60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 V300 H-120Z" fill="#086F6E" />
    </svg>
  );
}

function Japan() {
  return (
    <svg {...frame}>
      <rect width="540" height="300" fill="#26306E" />
      <circle className="s-sun" cx="270" cy="128" r="86" fill="#F2384B" />
      <path d="M60 236 L222 88 Q270 66 318 88 L480 236Z" fill="#5C6FC4" />
      <path d="M176 130 L222 88 Q270 66 318 88 L364 130 L340 124 L322 142 L300 122 L272 146 L246 122 L222 142 L202 124Z" fill="#fff" />
      <path d="M0 232 Q80 206 170 226 T360 222 T540 230 V300 H0Z" fill="#171D4A" />
      <rect y="256" width="540" height="8" fill="#8E9BE0" />
      {[20, 120, 220, 320, 420, 520].map((x) => <rect key={x} x={x} y="264" width="12" height="36" fill="#5C6FC4" />)}
      <g className="s-train">
        <path d="M0 224 H330 Q392 226 420 250 Q424 256 412 256 H0Z" fill="#F4F6FF" />
        <path d="M0 244 H416 Q420 250 418 252 H0Z" fill="#2F6BFF" />
        <path d="M346 229 Q372 232 386 240 H350Z" fill="#171D4A" />
        {[16, 50, 84, 118, 152, 186, 220, 254, 288].map((x) => <rect key={x} x={x} y="230" width="20" height="9" rx="3" fill="#171D4A" />)}
      </g>
      {[[70, 0], [150, 2.2], [236, 4.1], [330, 1.1], [410, 3.2], [490, 5]].map(([x, d]) => (
        <ellipse key={x} className="s-petal" cx={x} cy="-12" rx="7" ry="4.5" fill="#FFB3CF" style={{ animationDelay: `${-d}s` }} />
      ))}
    </svg>
  );
}

function Be6() {
  const spokes = [0, 72, 144, 216, 288];
  return (
    <svg {...frame}>
      <rect width="540" height="300" fill="#131722" />
      <g className="s-city" fill="#222A3F">
        {[0, 540].map((o) => (
          <g key={o} transform={`translate(${o} 0)`}>
            {[[0, 90, 60], [66, 130, 44], [116, 70, 52], [174, 112, 70], [250, 50, 46], [302, 100, 64], [372, 140, 40], [418, 78, 56], [480, 118, 54]].map(([x, y, w]) => (
              <rect key={x} x={x} y={y} width={w} height={210 - y} />
            ))}
            {[[16, 110], [36, 134], [134, 92], [196, 136], [264, 74], [270, 110], [326, 122], [436, 100], [452, 146], [500, 140]].map(([x, y]) => (
              <rect key={`${x}${y}`} x={x} y={y} width="8" height="12" fill="#FFD66B" />
            ))}
          </g>
        ))}
      </g>
      <rect y="210" width="540" height="90" fill="#0A0C12" />
      <g className="s-road" fill="#FFD66B">{[0, 120, 240, 360, 480, 600].map((x) => <rect key={x} x={x} y="272" width="64" height="6" />)}</g>
      <path className="s-beam" d="M450 192 L540 172 V244 L450 208Z" fill="#CFF6FF" />
      <g className="s-car">
        <path d="M84 224 Q70 190 96 178 L160 164 Q206 124 262 120 Q318 118 362 156 L432 172 Q458 180 458 206 L454 226Z" fill="#FF5A2C" />
        <path d="M178 164 Q214 134 260 131 L266 164Z M278 131 Q316 132 346 160 L278 164Z" fill="#0F1420" />
        <path d="M84 224 L454 226 L450 236 H92Z" fill="#1A1E2A" />
        <path d="M150 190 H380" stroke="#C53A12" strokeWidth="3" />
        <path className="s-drl" d="M448 182 H428 L420 198 H436" stroke="#EFFFFF" strokeWidth="5" fill="none" />
        <path d="M88 186 L112 184 L108 194 L86 196Z" fill="#FF2B45" />
        {[154, 390].map((cx) => (
          <g key={cx} transform={`translate(${cx} 230)`}>
            <circle r="31" fill="#06070B" />
            <g className="s-wheel">
              <circle r="21" fill="#C9D2E3" />
              {spokes.map((a) => <path key={a} d="M-3 0 L-6 -20 H6 L3 0Z" fill="#39415A" transform={`rotate(${a})`} />)}
              <circle r="5" fill="#FF5A2C" />
            </g>
          </g>
        ))}
      </g>
    </svg>
  );
}

function Wako() {
  return (
    <svg {...frame}>
      <rect width="540" height="300" fill="#7A1230" />
      <path className="s-spot" d="M110 -20 L-10 300 H190Z" fill="#A81F48" />
      <path className="s-spot s-late" d="M430 -20 L350 300 H550Z" fill="#A81F48" />
      {[["#F4F1EA", 206], ["#2B62FF", 236], ["#F4F1EA", 266]].map(([c, y]) => <rect key={y} className="s-rope" y={y} width="540" height="9" fill={c as string} />)}
      <g className="s-medal">
        <path d="M206 -30 L246 142 H262 L238 -30Z" fill="#FF9933" />
        <path d="M238 -30 L262 142 H278 L302 -30Z" fill="#fff" />
        <path d="M302 -30 L278 142 H294 L334 -30Z" fill="#138808" />
        <rect x="250" y="136" width="40" height="16" fill="#D99A00" />
        <circle cx="270" cy="208" r="62" fill="#D99A00" />
        <circle cx="270" cy="208" r="53" fill="#FFCB2E" />
        <path d="M256 186 L276 174 V240 M256 240 H296" stroke="#9A6700" strokeWidth="12" fill="none" />
        <clipPath id="vb-medal"><circle cx="270" cy="208" r="62" /></clipPath>
        <g clipPath="url(#vb-medal)"><rect className="s-sheen" x="150" y="120" width="34" height="180" fill="#fff" opacity=".65" /></g>
      </g>
    </svg>
  );
}

export const SCENES: Record<SubGoalKey, () => React.ReactElement> = { thailand: Thailand, japan: Japan, be6: Be6, wako: Wako };
