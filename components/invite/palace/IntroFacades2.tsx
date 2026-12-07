"use client";

/**
 * Illustrated fronts for the newer 3D openings (PalaceIntro): the kalyana
 * mandapam entrance, a Kerala padippura gatehouse among palms, a beach
 * arbor at sunset and a Mughal garden gateway. Same frame as
 * IntroFacades.tsx: a 400 × 520 box whose doorway (x 148–252, top
 * y ≈ 382, ground y = 520) sits behind the intro's CSS doors and lamps.
 * `lit` brightens windows and lamps.
 */

export interface ArtProps {
  id: (n: string) => string;
  url: (n: string) => string;
  lit: boolean;
}

/** Rounds a coordinate, so server and browser print identical numbers. */
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Deterministic random numbers, so server and client draw the same art. */
function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a * 1664525 + 1013904223) % 4294967296;
    return a / 4294967296;
  };
}

/** A leaf as a path: base at (x, y), pointing at angle `a`, length `l`. */
function leafPath(x: number, y: number, a: number, l: number, w: number) {
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const tx = x + dx * l;
  const ty = y + dy * l;
  const nx = -dy * w;
  const ny = dx * w;
  return `M${r1(x)} ${r1(y)} Q${r1(x + dx * l * 0.5 + nx)} ${r1(y + dy * l * 0.5 + ny)} ${r1(tx)} ${r1(ty)} Q${r1(x + dx * l * 0.5 - nx)} ${r1(y + dy * l * 0.5 - ny)} ${r1(x)} ${r1(y)} Z`;
}

/** A palm frond from (x, y): rises along angle `a`, then droops at the tip. */
function frondPath(x: number, y: number, a: number, l: number, w: number) {
  const tx = x + Math.cos(a) * l;
  const ty = y + Math.sin(a) * l + l * 0.45;
  const cx = x + Math.cos(a) * l * 0.55;
  const cy = y + Math.sin(a) * l * 0.55 - l * 0.18;
  return `M${r1(x)} ${r1(y)} Q${r1(cx)} ${r1(cy - w)} ${r1(tx)} ${r1(ty)} Q${r1(cx)} ${r1(cy + w)} ${r1(x)} ${r1(y)} Z`;
}

/* ------------------------------------------------------------------ */
/* Kalyana mandapam                                                    */
/* ------------------------------------------------------------------ */

export function Mandapam({ id, url, lit }: ArtProps) {
  const glass = lit ? "#FFC870" : "#4A2E26";
  const marigolds = ["#F28C1B", "#F7C531", "#E2541B", "#FFF8EC"];
  // Flower arch over the door
  const arch = Array.from({ length: 30 }, (_, i) => {
    const a = Math.PI - (i / 29) * Math.PI;
    return { x: 200 + Math.cos(a) * 66, y: 384 - Math.sin(a) * 48, c: marigolds[i % 4] };
  });
  // Mango leaves across the door top
  const leaves = Array.from({ length: 17 }, (_, i) => ({ x: 146 + i * 6.75, y: 384 + Math.sin((i / 16) * Math.PI) * 3 }));
  const banana = (cx: number, flip: number) => (
    <g>
      <rect x={cx - 6} y={330} width={12} height={190} fill={url("trunk")} />
      {[-2.4, -2, -1.5, -1.1, -0.6, -0.2].map((a, i) => (
        <path key={i} d={leafPath(cx, 336, flip > 0 ? a : Math.PI - a, 70 + (i % 2) * 18, 15)} fill={i % 2 ? "#3E8E3A" : "#2F7A32"} stroke="#1E5A22" strokeWidth="1" />
      ))}
    </g>
  );
  return (
    <>
      <defs>
        <linearGradient id={id("wall")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F3E6CC" />
          <stop offset="1" stopColor="#D9C29A" />
        </linearGradient>
        <linearGradient id={id("trunk")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6E8E3A" />
          <stop offset="0.5" stopColor="#A6C060" />
          <stop offset="1" stopColor="#5E7E30" />
        </linearGradient>
        <linearGradient id={id("door")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3A1A10" />
          <stop offset="1" stopColor="#1C0A06" />
        </linearGradient>
      </defs>
      {/* Roofline: a parapet with kalasams and fairy lights */}
      <path d="M40 262 L40 238 Q200 200 360 238 L360 262 Z" fill="#7A1420" />
      <path d="M40 238 Q200 200 360 238" fill="none" stroke="#D4A017" strokeWidth="3" />
      {Array.from({ length: 25 }, (_, i) => {
        const x = 46 + i * 12.8;
        const y = 238 - Math.sin(((x - 40) / 320) * Math.PI) * 30;
        return <circle key={i} cx={r1(x)} cy={r1(y - 3)} r="1.8" fill={lit ? "#FFE38A" : "#8A6A30"} />;
      })}
      {[120, 200, 280].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={x === 200 ? 204 : 222} rx="7" ry="8" fill="#D4A017" />
          <path d={`M${x - 3} ${x === 200 ? 197 : 215} L${x} ${x === 200 ? 184 : 204} L${x + 3} ${x === 200 ? 197 : 215} Z`} fill="#D4A017" />
        </g>
      ))}
      {/* The hall front */}
      <rect x="40" y="262" width="320" height="258" fill={url("wall")} />
      <rect x="40" y="262" width="320" height="6" fill="#D4A017" />
      <rect x="40" y="478" width="320" height="42" fill="#7A1420" />
      <rect x="40" y="474" width="320" height="4" fill="#D4A017" />
      {/* Upper windows */}
      {[72, 112, 288, 328].map((x) => (
        <g key={x}>
          <path d={`M${x - 11} 330 V300 Q${x} 284 ${x + 11} 300 V330 Z`} fill={glass} stroke="#7A1420" strokeWidth="3" />
        </g>
      ))}
      {/* Door frame and doorway */}
      <rect x="140" y="374" width="120" height="146" fill="#D4A017" />
      <rect x="148" y="382" width="104" height="138" fill={url("door")} />
      {/* Marigold strings beside the door */}
      {[130, 136, 264, 270].map((x) =>
        Array.from({ length: 11 }, (_, i) => <circle key={`${x}-${i}`} cx={x} cy={392 + i * 9} r="3" fill={marigolds[(i + x) % 3]} />)
      )}
      {/* Flower arch and thoranam */}
      {arch.map((f, i) => (
        <circle key={i} cx={r1(f.x)} cy={r1(f.y)} r="4.4" fill={f.c} />
      ))}
      {leaves.map((l, i) => (
        <path key={i} d={leafPath(l.x, l.y, Math.PI / 2 + (i % 2 ? 0.12 : -0.12), 14, 3.4)} fill="#2F7A32" />
      ))}
      {banana(66, 1)}
      {banana(334, -1)}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Kerala padippura among palms                                        */
/* ------------------------------------------------------------------ */

export function Backwaters({ id, url, lit }: ArtProps) {
  const rand = rng(41);
  const palm = (bx: number, lean: number, h: number) => {
    const tx = bx + lean;
    const ty = 520 - h;
    return (
      <g>
        <path d={`M${bx - 6} 520 Q${bx + lean * 0.2} ${520 - h * 0.55} ${tx - 3} ${ty} L${tx + 3} ${ty} Q${bx + lean * 0.2 + 8} ${520 - h * 0.55} ${bx + 6} 520 Z`} fill={url("palmTrunk")} />
        {Array.from({ length: 10 }, (_, i) => {
          // Fronds all round the crown: out to each side and drooping.
          const a = -Math.PI + (i / 9) * Math.PI + (rand() - 0.5) * 0.15;
          return <path key={i} d={frondPath(tx, ty, a, 56 + rand() * 18, 7)} fill={i % 2 ? "#2E6B3A" : "#3C7E44"} />;
        })}
        <circle cx={tx} cy={ty + 4} r="5" fill="#6A4A1A" />
      </g>
    );
  };
  return (
    <>
      <defs>
        <linearGradient id={id("laterite")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A0502E" />
          <stop offset="1" stopColor="#6E3420" />
        </linearGradient>
        <linearGradient id={id("tile")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8A3A22" />
          <stop offset="1" stopColor="#5A2414" />
        </linearGradient>
        <linearGradient id={id("palmTrunk")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5A4430" />
          <stop offset="0.5" stopColor="#8A7050" />
          <stop offset="1" stopColor="#4A3826" />
        </linearGradient>
        <linearGradient id={id("water")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E8A070" />
          <stop offset="1" stopColor="#2A4A5A" />
        </linearGradient>
      </defs>
      {/* Lagoon either side */}
      <rect x="0" y="488" width="400" height="32" fill={url("water")} opacity="0.85" />
      {palm(40, 22, 330)}
      {palm(362, -26, 300)}
      {/* Laterite walls and the gatehouse */}
      <rect x="60" y="430" width="280" height="90" fill={url("laterite")} />
      {Array.from({ length: 5 }, (_, r) => (
        <line key={r} x1="60" x2="340" y1={438 + r * 17} y2={438 + r * 17} stroke="rgba(40,16,8,0.45)" strokeWidth="1.2" />
      ))}
      <rect x="118" y="352" width="164" height="168" fill={url("laterite")} />
      {[124, 270].map((x) => (
        <rect key={x} x={x} y="360" width="8" height="160" fill="#4A2A14" />
      ))}
      {/* The sloping tiled roof with its carved gable */}
      <path d="M86 360 L200 250 L314 360 Z" fill={url("tile")} />
      {Array.from({ length: 9 }, (_, i) => {
        const y = 270 + i * 10.5;
        const half = ((y - 250) / 110) * 114;
        return <line key={i} x1={r1(200 - half)} x2={r1(200 + half)} y1={r1(y)} y2={r1(y)} stroke="rgba(30,10,4,0.5)" strokeWidth="1.4" />;
      })}
      <path d="M160 322 L200 284 L240 322 Z" fill="#7A4A22" stroke="#D4A017" strokeWidth="2" />
      <circle cx="200" cy="306" r="6" fill={lit ? "#FFC870" : "#3A2414"} />
      <path d="M80 362 L200 246 L320 362" fill="none" stroke="#3A1A0C" strokeWidth="6" />
      <rect x="196" y="236" width="8" height="14" fill="#D4A017" />
      {/* Doorway */}
      <rect x="144" y="378" width="112" height="142" fill="#3A1A0C" />
      <rect x="148" y="382" width="104" height="138" fill="#1C0A06" />
      {/* Kuruthola: coconut-leaf ornaments hanging at the eaves */}
      {Array.from({ length: 14 }, (_, i) => {
        const x = 96 + i * 16;
        return <path key={i} d={`M${x} 362 L${x - 3} 380 L${x} 377 L${x + 3} 380 Z`} fill="#E8D890" />;
      })}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* A beach arbor at sunset                                             */
/* ------------------------------------------------------------------ */

export function Seaside({ id, url, lit }: ArtProps) {
  const blooms = ["#FFFFFF", "#F8CDB8", "#E8957A", "#FCE8DC"];
  const cluster = (cx: number, cy: number, n: number, seed: number) => {
    const rand = rng(seed);
    return Array.from({ length: n }, (_, i) => (
      <circle key={i} cx={r1(cx + (rand() - 0.5) * 34)} cy={r1(cy + (rand() - 0.5) * 22)} r={r1(4 + rand() * 4)} fill={blooms[i % 4]} />
    ));
  };
  return (
    <>
      <defs>
        <radialGradient id={id("sun")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFF1C8" />
          <stop offset="0.55" stopColor="#FFB070" />
          <stop offset="1" stopColor="#FF8A5A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("sea")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E89A7A" />
          <stop offset="0.4" stopColor="#5A5A8A" />
          <stop offset="1" stopColor="#2A3A5A" />
        </linearGradient>
        <linearGradient id={id("sand")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E8C8A0" />
          <stop offset="1" stopColor="#B08A62" />
        </linearGradient>
        <linearGradient id={id("drape")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="1" stopColor="#F6E6DA" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      {/* The sun on the horizon, the sea and the sand */}
      <circle cx="200" cy="392" r={lit ? 96 : 80} fill={url("sun")} />
      <rect x="0" y="392" width="400" height="80" fill={url("sea")} />
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} d={`M${20 + i * 64} ${412 + (i % 3) * 14} q14 -4 28 0 t28 0`} fill="none" stroke="rgba(255,236,220,0.55)" strokeWidth="1.6" />
      ))}
      <path d="M0 470 Q200 452 400 470 L400 520 L0 520 Z" fill={url("sand")} />
      <path d="M0 470 Q200 452 400 470" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="2.5" />
      {/* The arbor: two posts, a beam, fabric draped over it */}
      {[136, 252].map((x) => (
        <rect key={x} x={x} y="322" width="12" height="198" fill="#F4ECE2" stroke="#C8B8A6" strokeWidth="1" />
      ))}
      <rect x="112" y="316" width="176" height="12" fill="#F4ECE2" stroke="#C8B8A6" strokeWidth="1" />
      <path d="M116 326 Q200 368 284 326 L284 334 Q200 378 116 334 Z" fill={url("drape")} />
      <path d="M118 326 Q108 400 124 520 L136 520 Q128 410 138 330 Z" fill={url("drape")} />
      <path d="M282 326 Q292 400 276 520 L264 520 Q272 410 262 330 Z" fill={url("drape")} />
      {cluster(128, 322, 12, 3)}
      {cluster(272, 322, 12, 5)}
      {cluster(200, 318, 8, 7)}
      {/* Lanterns on the sand */}
      {[70, 330].map((x) => (
        <g key={x}>
          <rect x={x - 9} y="488" width="18" height="24" rx="2" fill="rgba(255,255,255,0.25)" stroke="#E8D8C8" strokeWidth="1.5" />
          <circle cx={x} cy="500" r="4" fill={lit ? "#FFD27A" : "#8A6A4A"} />
        </g>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Beach mandap at golden hour                                         */
/* ------------------------------------------------------------------ */

export function Beach({ id, url, lit }: ArtProps) {
  const roses = ["#C8283C", "#F28C9A", "#FFFFFF", "#F8B4A0", "#E2475A"];
  const rand = rng(31);
  // The ring of roses round the doorway, fuller at the shoulders
  const ring = Array.from({ length: 70 }, (_, i) => {
    const a = -0.28 * Math.PI + (i / 69) * 1.56 * Math.PI;
    const thick = 6 + 9 * Math.abs(Math.sin(a + 0.6));
    const rr = 84 + (rand() - 0.5) * thick;
    return { x: 200 + Math.cos(a) * rr, y: 432 - Math.sin(a) * rr, r: 4 + rand() * 4.5, c: roses[Math.floor(rand() * roses.length)] };
  });
  const leaves = Array.from({ length: 26 }, (_, i) => {
    const a = -0.28 * Math.PI + (i / 25) * 1.56 * Math.PI;
    const rr = 84 + (rand() - 0.5) * 18;
    return leafPath(200 + Math.cos(a) * rr, 432 - Math.sin(a) * rr, -a + (rand() - 0.5), 12, 4);
  });
  // String lights swagging across the sky
  const strands = [
    { y: 250, sag: 40 },
    { y: 300, sag: 30 },
  ];
  return (
    <>
      <defs>
        <radialGradient id={id("sun")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFFBE6" />
          <stop offset="0.3" stopColor="#FFE2A0" />
          <stop offset="0.7" stopColor="#FFB27A" stopOpacity="0.6" />
          <stop offset="1" stopColor="#FF9A7A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("sea")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFD9A0" />
          <stop offset="0.25" stopColor="#4A9AB0" />
          <stop offset="1" stopColor="#1E5E86" />
        </linearGradient>
        <linearGradient id={id("sand")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F2D6AE" />
          <stop offset="1" stopColor="#C8A07A" />
        </linearGradient>
        <radialGradient id={id("bulb")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFF6D0" />
          <stop offset="0.4" stopColor="#FFD27A" stopOpacity="0.9" />
          <stop offset="1" stopColor="#FFB050" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* A big low sun, the sea with its gold path, the sand */}
      <circle cx="200" cy="384" r={lit ? 120 : 100} fill={url("sun")} />
      {/* Sea and sand run far past the frame, so a wide screen never sees an edge */}
      <rect x="-1200" y="384" width="2800" height="90" fill={url("sea")} />
      <path d="M186 386 L214 386 L236 474 L164 474 Z" fill="#FFE6B0" opacity="0.35" />
      {Array.from({ length: 24 }, (_, i) => (
        <path key={i} d={`M${-390 + i * 50} ${404 + (i % 3) * 18} q12 -4 24 0 t24 0`} fill="none" stroke="rgba(255,244,226,0.6)" strokeWidth="1.6" />
      ))}
      <path d="M-1200 476 L0 470 Q200 452 400 470 L1600 476 L1600 1400 L-1200 1400 Z" fill={url("sand")} />
      <path d="M-1200 476 L0 470 Q200 452 400 470 L1600 476" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="2.5" />
      {/* Palms leaning in from both sides */}
      {[
        { x: 30, dir: 1 },
        { x: 370, dir: -1 },
      ].map(({ x, dir }) => (
        <g key={x}>
          <path d={`M${x - 6} 520 Q${x + dir * 6} 420 ${x + dir * 34} 330 L${x + dir * 40} 332 Q${x + dir * 16} 424 ${x + 8} 520 Z`} fill="#6A4A32" />
          {[-2.6, -2.1, -1.6, -1.1, -0.6, -0.2].map((a, k) => (
            <path key={k} d={frondPath(x + dir * 37, 330, dir > 0 ? a : -Math.PI - a, 70, 9)} fill={k % 2 ? "#2E6A3E" : "#3E7A4A"} />
          ))}
        </g>
      ))}
      {/* String lights */}
      {strands.map(({ y, sag }, s) => (
        <g key={s}>
          <path d={`M0 ${y} Q200 ${y + sag * 2} 400 ${y}`} fill="none" stroke="#3A2E2A" strokeWidth="1" />
          {Array.from({ length: 17 }, (_, i) => {
            const t = i / 16;
            const bx = t * 400;
            const by = y + sag * 2 * 2 * t * (1 - t) + 4;
            return (
              <g key={i}>
                <circle cx={r1(bx)} cy={r1(by)} r={lit ? 9 : 6} fill={url("bulb")} />
                <circle cx={r1(bx)} cy={r1(by)} r="1.8" fill={lit ? "#FFF6D0" : "#C8A070"} />
              </g>
            );
          })}
        </g>
      ))}
      {/* The aisle: a white runner edged with marigolds */}
      <path d="M176 474 L224 474 L262 520 L138 520 Z" fill="#FFFDF8" />
      {Array.from({ length: 10 }, (_, i) => {
        const t = i / 9;
        return (
          <g key={i}>
            <circle cx={r1(176 - t * 38)} cy={r1(474 + t * 46)} r={r1(2.5 + t * 2)} fill={i % 2 ? "#F28C1B" : "#F7C531"} />
            <circle cx={r1(224 + t * 38)} cy={r1(474 + t * 46)} r={r1(2.5 + t * 2)} fill={i % 2 ? "#F7C531" : "#F28C1B"} />
          </g>
        );
      })}
      {/* The rose ring arch on two gold posts */}
      {[128, 272].map((x) => (
        <rect key={x} x={x - 2} y="468" width="4" height="52" fill="#E8A33A" />
      ))}
      <path
        d={`M${r1(200 + Math.cos(-0.28 * Math.PI) * 84)} ${r1(432 - Math.sin(-0.28 * Math.PI) * 84)} A84 84 0 1 0 ${r1(200 + Math.cos(1.28 * Math.PI) * 84)} ${r1(432 - Math.sin(1.28 * Math.PI) * 84)}`}
        fill="none"
        stroke="#E8A33A"
        strokeWidth="3"
      />
      {leaves.map((d, i) => (
        <path key={i} d={d} fill={i % 2 ? "#3E7A4A" : "#5A9A5A"} />
      ))}
      {ring.map((b, i) => (
        <circle key={i} cx={r1(b.x)} cy={r1(b.y)} r={r1(b.r)} fill={b.c} stroke="rgba(120,20,40,0.25)" strokeWidth="0.6" />
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Mughal garden gateway                                               */
/* ------------------------------------------------------------------ */

export function Mughal({ id, url, lit }: ArtProps) {
  const glass = lit ? "#FFC870" : "#2A2420";
  const pointed = (x: number, y: number, w: number, h: number) =>
    `M${x} ${y + h} V${y + w * 0.55} Q${x} ${y + w * 0.1} ${x + w / 2} ${y} Q${x + w} ${y + w * 0.1} ${x + w} ${y + w * 0.55} V${y + h} Z`;
  const onion = (cx: number, base: number, r: number) =>
    `M${cx - r} ${base} C${cx - r * 1.35} ${base - r * 0.9} ${cx - r * 0.3} ${base - r * 1.5} ${cx} ${base - r * 2.1} C${cx + r * 0.3} ${base - r * 1.5} ${cx + r * 1.35} ${base - r * 0.9} ${cx + r} ${base} Z`;
  const chhatri = (cx: number, base: number) => (
    <g>
      {[-10, 10].map((dx) => (
        <rect key={dx} x={cx + dx - 2} y={base - 20} width="4" height="20" fill="#F4EEE2" />
      ))}
      <rect x={cx - 15} y={base - 24} width="30" height="5" fill="#E8E0D0" />
      <path d={onion(cx, base - 24, 12)} fill="#F8F4EA" stroke="#CFC6B4" strokeWidth="1" />
      <rect x={cx - 1} y={base - 54} width="2" height="8" fill="#D9B45A" />
    </g>
  );
  return (
    <>
      <defs>
        <linearGradient id={id("sandstone")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B4543A" />
          <stop offset="1" stopColor="#7A3020" />
        </linearGradient>
        <linearGradient id={id("marble")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#E2DACA" />
        </linearGradient>
        <linearGradient id={id("recess")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5A2418" />
          <stop offset="1" stopColor="#2A0E08" />
        </linearGradient>
      </defs>
      {/* Great dome behind, and minarets */}
      <path d={onion(200, 236, 52)} fill={url("marble")} stroke="#CFC6B4" strokeWidth="1.5" />
      <rect x="198" y="112" width="4" height="22" fill="#D9B45A" />
      <path d="M200 104 a6 6 0 1 0 5 9 a5 5 0 1 1 -5 -9 Z" fill="#D9B45A" />
      {[34, 366].map((x) => (
        <g key={x}>
          <rect x={x - 7} y="200" width="14" height="320" fill={url("marble")} />
          {[260, 340, 420].map((y) => (
            <rect key={y} x={x - 10} y={y} width="20" height="5" fill="#CFC6B4" />
          ))}
          <path d={onion(x, 200, 10)} fill={url("marble")} stroke="#CFC6B4" strokeWidth="1" />
        </g>
      ))}
      {/* The pishtaq: a red sandstone frame with marble inlay */}
      <rect x="66" y="236" width="268" height="284" fill={url("sandstone")} />
      <rect x="76" y="246" width="248" height="274" fill="none" stroke="#F4EEE2" strokeWidth="4" />
      <rect x="84" y="254" width="232" height="10" fill="#D9B45A" opacity="0.85" />
      {/* Inlaid star pattern either side of the arch */}
      {[96, 272].map((x) =>
        [300, 360, 420].map((y) => <path key={`${x}${y}`} d={`M${x + 16} ${y} l6 10 l10 2 l-8 7 l2 11 l-10 -5 l-10 5 l2 -11 l-8 -7 l10 -2 Z`} fill="#F4EEE2" opacity="0.85" />)
      )}
      {/* The arch recess, the doorway inside it, jali windows */}
      <path d={pointed(126, 286, 148, 234)} fill={url("recess")} stroke="#F4EEE2" strokeWidth="4" />
      {[150, 228].map((x) => (
        <path key={x} d={pointed(x, 318, 22, 40)} fill={glass} opacity="0.9" />
      ))}
      <rect x="148" y="382" width="104" height="138" fill="#1A0806" />
      {chhatri(84, 236)}
      {chhatri(316, 236)}
    </>
  );
}
