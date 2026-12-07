"use client";

import type { CSSProperties } from "react";
import { motion, useTransform, type MotionValue } from "framer-motion";
import b from "./beach.module.css";
import p from "./palace.module.css";

/**
 * Beach Mandap 3D's painted layer: hand-drawn pieces over the 3D beach and
 * under the words, so the page reads as an illustration come to life. A
 * garland of marigolds and roses and a strand of fairy lights across the
 * top, palm fronds framing the bottom corners, paper lanterns drifting up,
 * a few petals falling and the low sun's flare. They move against the
 * scroll at their own depths (parallax). Decorative only: no pointer
 * events, hidden from screen readers. Reduced motion: drawn, still.
 */

/** Rounds, so server and browser print identical numbers. */
const r1 = (n: number) => Math.round(n * 10) / 10;

const ROSES = ["#C8283C", "#F28C9A", "#FFFFFF", "#F8B4A0", "#E2475A"];
const MARIGOLD = ["#F7C531", "#F28C1B", "#FFB020"];
const TILES = [0, 1, 2, 3, 4];

/** The flower garland swagging across the top, with hanging tassels. */
function Garland() {
  const beads = Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    // two swags
    const u = (t * 2) % 1;
    const x = t * 400;
    const y = 6 + Math.sin(Math.PI * u) * 26;
    return { x, y, c: i % 4 === 0 ? ROSES[(i / 4) % ROSES.length] : MARIGOLD[i % MARIGOLD.length], r: i % 4 === 0 ? 5.2 : 4.2 };
  });
  const tassels = [100, 200, 300].map((x) => ({ x, len: x === 200 ? 6 : 4 }));
  return (
    <svg viewBox="0 0 400 90" preserveAspectRatio="xMidYMin meet">
      <path d="M0 6 Q100 58 200 6 Q300 58 400 6" fill="none" stroke="#2E6A3E" strokeWidth="2" />
      {beads.map((d, i) => (
        <circle key={i} cx={r1(d.x)} cy={r1(d.y)} r={d.r} fill={d.c} stroke="rgba(90,30,20,0.25)" strokeWidth="0.5" />
      ))}
      {tassels.map(({ x, len }) => (
        <g key={x}>
          {Array.from({ length: len }, (_, k) => (
            <circle key={k} cx={x} cy={10 + k * 7} r={k === len - 1 ? 4.4 : 3.4} fill={k === len - 1 ? "#FFFFFF" : MARIGOLD[k % MARIGOLD.length]} />
          ))}
        </g>
      ))}
    </svg>
  );
}

/** A strand of fairy lights, each bulb twinkling on its own beat. */
function FairyLights({ still }: { still: boolean }) {
  const n = 23;
  return (
    <svg viewBox="0 0 400 110" preserveAspectRatio="xMidYMin meet">
      <path d="M-10 18 Q95 92 200 30 Q305 92 410 18" fill="none" stroke="rgba(40,30,30,0.7)" strokeWidth="0.8" />
      {Array.from({ length: n }, (_, i) => {
        const t = i / (n - 1);
        // follow the same two curves as the wire
        const seg = t < 0.5 ? t * 2 : (t - 0.5) * 2;
        const [x0, y0, cx, cy, x1, y1] = t < 0.5 ? [-10, 18, 95, 92, 200, 30] : [200, 30, 305, 92, 410, 18];
        const x = (1 - seg) ** 2 * x0 + 2 * (1 - seg) * seg * cx + seg ** 2 * x1;
        const y = (1 - seg) ** 2 * y0 + 2 * (1 - seg) * seg * cy + seg ** 2 * y1 + 4;
        return (
          <g key={i} className={still ? undefined : b.twinkle} style={{ animationDelay: `${r1((i * 0.37) % 2.4)}s` } as CSSProperties}>
            <circle cx={r1(x)} cy={r1(y)} r="7" fill="url(#beach-bulb)" />
            <circle cx={r1(x)} cy={r1(y)} r="1.7" fill="#FFF6D0" />
          </g>
        );
      })}
      <defs>
        <radialGradient id="beach-bulb" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFF6D0" />
          <stop offset="0.35" stopColor="#FFD27A" stopOpacity="0.85" />
          <stop offset="1" stopColor="#FFB050" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}

/** Palm fronds reaching in from a bottom corner, painted in two greens. */
function Fronds({ flip }: { flip?: boolean }) {
  const fronds = [
    { a: -78, l: 210, w: 30 },
    { a: -55, l: 230, w: 34 },
    { a: -32, l: 220, w: 32 },
    { a: -10, l: 190, w: 28 },
    { a: -100, l: 170, w: 26 },
  ];
  return (
    <svg viewBox="0 0 260 300" className={`${b.fronds} ${flip ? b.right : b.left}`}>
      {fronds.map(({ a, l, w }, i) => {
        const rad = (a * Math.PI) / 180;
        const x0 = 10;
        const y0 = 300;
        const tx = x0 + Math.cos(rad) * l;
        const ty = y0 + Math.sin(rad) * l + l * 0.32;
        const cx = x0 + Math.cos(rad) * l * 0.55;
        const cy = y0 + Math.sin(rad) * l * 0.55 - l * 0.12;
        // leaflets along the rib
        const leaflets = Array.from({ length: 14 }, (_, k) => {
          const t = (k + 2) / 16;
          const px = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t ** 2 * tx;
          const py = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t ** 2 * ty;
          const len = w * (1 - t * 0.6);
          const side = k % 2 ? 1 : -1;
          const ang = rad + side * 1.1 + 0.5;
          return `M${r1(px)} ${r1(py)} q${r1(Math.cos(ang) * len * 0.5)} ${r1(Math.sin(ang) * len * 0.5 - 4)} ${r1(Math.cos(ang) * len)} ${r1(Math.sin(ang) * len + 6)}`;
        });
        return (
          <g key={i} className={b.frond} style={{ animationDelay: `${i * 0.6}s`, transformOrigin: "10px 300px" } as CSSProperties}>
            <path d={`M${x0} ${y0} Q${r1(cx)} ${r1(cy)} ${r1(tx)} ${r1(ty)}`} fill="none" stroke="#24502E" strokeWidth="3" strokeLinecap="round" />
            {leaflets.map((d, k) => (
              <path key={k} d={d} fill="none" stroke={k % 3 ? "#2E6A3E" : "#3E8A4E"} strokeWidth={r1(5 - k * 0.2)} strokeLinecap="round" />
            ))}
          </g>
        );
      })}
    </svg>
  );
}

/** A paper sky lantern with its glow. */
function PaperLantern({ i }: { i: number }) {
  const left = [12, 26, 44, 63, 78, 88][i % 6];
  const size = [22, 16, 26, 14, 20, 18][i % 6];
  return (
    <span
      className={b.lantern}
      style={{ left: `${left}%`, width: size, height: size * 1.25, animationDelay: `${i * 3.1}s`, animationDuration: `${20 + (i % 3) * 5}s` } as CSSProperties}
    />
  );
}

export default function BeachOverlay({ progress, still }: { progress: MotionValue<number>; still: boolean }) {
  // Nearer things move more as the guest scrolls.
  const topY = useTransform(progress, [0, 1], still ? ["0%", "0%"] : ["0%", "-35%"]);
  const frondsY = useTransform(progress, [0, 0.5, 1], still ? ["0%", "0%", "0%"] : ["0%", "8%", "0%"]);
  const flare = useTransform(progress, [0, 0.6, 1], [0.9, 0.55, 0.85]);
  return (
    <div className={`${b.overlay} ${still ? b.still : ""}`} aria-hidden>
      <motion.div className={b.flare} style={{ opacity: flare }} />
      {!still && (
        <div className={b.lanterns}>
          {Array.from({ length: 6 }, (_, i) => (
            <PaperLantern key={i} i={i} />
          ))}
        </div>
      )}
      {!still && (
        <div className={b.petals}>
          {Array.from({ length: 12 }, (_, i) => (
            <span
              key={i}
              style={{
                left: `${(i * 41 + 9) % 100}%`,
                background: ROSES[i % ROSES.length],
                animationDelay: `${r1((i * 1.3) % 9)}s`,
                animationDuration: `${9 + (i % 4) * 2}s`,
              }}
            />
          ))}
        </div>
      )}
      <motion.div className={b.top} style={{ y: topY }}>
        {/* Tiled at a fixed size, so a wide screen gets more swags, not bigger ones */}
        <div className={b.lights}>
          {TILES.map((k) => (
            <FairyLights key={k} still={still} />
          ))}
        </div>
        <div className={b.garland}>
          {TILES.map((k) => (
            <Garland key={k} />
          ))}
        </div>
      </motion.div>
      <motion.div className={b.bottom} style={{ y: frondsY }}>
        <Fronds />
        <Fronds flip />
      </motion.div>
    </div>
  );
}

/**
 * The bride and groom, painted from behind, walking up the runner towards
 * the rose ring as the guest scrolls. For the painted fallback (PalaceArt),
 * which shows without WebGL or while the 3D beach loads; the 3D beach has
 * its own walking couple.
 */
export function PaintedCouple({ progress, still }: { progress: MotionValue<number>; still: boolean }) {
  // From the near end of the runner (y 520 of 520) to the arch (y 474)
  const bottom = useTransform(progress, [0, 0.8], still ? ["2%", "2%"] : ["-3%", "8.4%"]);
  const height = useTransform(progress, [0, 0.8], still ? ["12%", "12%"] : ["17%", "5.5%"]);
  // A little bob for each step
  const bob = useTransform(progress, (v) => (still ? 0 : -Math.abs(Math.sin(v * 90)) * 3));
  return (
    <motion.svg viewBox="0 0 80 120" className={p.paintedCouple} style={{ bottom, height, y: bob }} aria-hidden>
      {/* groom: ivory sherwani, red safa, maroon stole */}
      <rect x="15" y="92" width="6" height="26" rx="2" fill="#FBF4E6" />
      <rect x="23" y="92" width="6" height="26" rx="2" fill="#FBF4E6" />
      <path d="M12 44 Q22 38 32 44 L35 96 L9 96 Z" fill="#F6EAD2" />
      <rect x="9" y="94" width="26" height="3" fill="#E0A83A" />
      <path d="M14 44 L22 70 L18 72 L10 48 Z" fill="#8E1A2E" />
      <path d="M9 46 L5 76" stroke="#F6EAD2" strokeWidth="5" strokeLinecap="round" />
      <path d="M33 47 L40 70" stroke="#F6EAD2" strokeWidth="5" strokeLinecap="round" />
      <rect x="19" y="34" width="6" height="8" fill="#B07A56" />
      <circle cx="22" cy="29" r="8" fill="#B07A56" />
      <ellipse cx="22" cy="24" rx="9.5" ry="7" fill="#C8283C" />
      <path d="M20 28 L18 46 L24 46 Z" fill="#C8283C" />
      {/* bride: red lehenga with a gold hem, gold veil, jasmine in her hair */}
      <path d="M52 56 L68 56 L78 116 L42 116 Z" fill="#B81E3A" />
      <path d="M42 113 L78 113 L78 117 L42 117 Z" fill="#E0A83A" />
      <path d="M53 40 Q60 36 67 40 L68 58 L52 58 Z" fill="#B81E3A" />
      <path d="M53 46 L41 70" stroke="#B07A56" strokeWidth="4" strokeLinecap="round" />
      <path d="M67 46 L72 72" stroke="#B07A56" strokeWidth="4" strokeLinecap="round" />
      <circle cx="40.5" cy="70.5" r="3" fill="#B07A56" />
      <circle cx="60" cy="31" r="7.5" fill="#1A1210" />
      <circle cx="60" cy="36" r="4.5" fill="#1A1210" />
      <circle cx="60" cy="36" r="5.5" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="2 1.2" />
      <path d="M60 40 L60 72" stroke="#1A1210" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M52 30 Q60 22 68 30 L76 100 Q60 106 44 100 Z" fill="#F2B44A" opacity="0.55" />
    </motion.svg>
  );
}
