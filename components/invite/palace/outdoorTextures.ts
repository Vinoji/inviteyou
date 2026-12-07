import { canvas, grain, seeded, toTexture } from "./textures";

/**
 * Procedural textures for the outdoor 3D worlds: Kerala Backwaters (dusk
 * sky, lagoon, laterite, grass, clay tiles, thatch), Seaside Sunset
 * (sunset sky, sea, sand) and Mughal Garden (night sky with a crescent,
 * red sandstone with marble inlay, marble, pool water, garden path,
 * parterre). Painted on canvases at load, like the other worlds.
 */

/** A vertical sky gradient (1 px wide is enough for a dome), with stars. */
function skyGradient(size: number, stops: [number, string][], stars: number, seed: number, starsTo = 0.35) {
  const rand = seeded(seed);
  const [c, g] = canvas(16, size);
  const grad = g.createLinearGradient(0, 0, 0, size);
  stops.forEach(([at, col]) => grad.addColorStop(at, col));
  g.fillStyle = grad;
  g.fillRect(0, 0, 16, size);
  for (let i = 0; i < stars; i++) {
    g.fillStyle = `rgba(255,255,255,${0.3 + rand() * 0.6})`;
    g.fillRect(rand() * 16, rand() * size * starsTo, 0.6, 0.6);
  }
  return toTexture(c, true);
}

/** Rippling water: a base gradient with light streaks (scrolled each frame). */
function waterTexture(size: number, seed: number, base: [string, string], streak: string) {
  const rand = seeded(seed);
  const [c, g] = canvas(size);
  const grad = g.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, base[0]);
  grad.addColorStop(0.5, base[1]);
  grad.addColorStop(1, base[0]);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 120; i++) {
    g.strokeStyle = streak.replace("A", (0.12 + rand() * 0.4).toFixed(2));
    g.lineWidth = 1 + rand() * 2;
    const y = rand() * size;
    const x = rand() * size;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 18, y - 3, x + 34 + rand() * 40, y);
    g.stroke();
  }
  return toTexture(c, true, [6, 6]);
}

/* ------------------------------------------------------------------ */
/* Kerala Backwaters                                                   */
/* ------------------------------------------------------------------ */

/** Red laterite blocks, for the path and the walls. One tile = 2 × 2 m. */
function laterite(size: number, repeat: [number, number]) {
  const rand = seeded(401);
  const [c, g] = canvas(size);
  g.fillStyle = "#9A4A2C";
  g.fillRect(0, 0, size, size);
  grain(g, size, size, rand, 4, "rgba(220,140,90,0.35)", "rgba(40,14,6,0.45)");
  // Pitted, porous stone
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(40,14,6,${0.2 + rand() * 0.4})`;
    g.beginPath();
    g.arc(rand() * size, rand() * size, 0.6 + rand() * 2.4, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = "rgba(40,14,6,0.7)";
  g.lineWidth = size / 128;
  for (let r = 0; r < 4; r++) {
    const y = (r * size) / 4;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(size, y);
    g.stroke();
    for (let k = 0; k < 2; k++) {
      const x = ((k + (r % 2) * 0.5) * size) / 2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, y + size / 4);
      g.stroke();
    }
  }
  return toTexture(c, true, repeat);
}

function grass(size: number, base: string, seed: number) {
  const rand = seeded(seed);
  const [c, g] = canvas(size);
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 2200; i++) {
    g.strokeStyle = `rgba(${40 + rand() * 60},${90 + rand() * 70},${30 + rand() * 30},0.6)`;
    g.lineWidth = 1;
    const x = rand() * size;
    const y = rand() * size;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rand() - 0.5) * 3, y - 3 - rand() * 4);
    g.stroke();
  }
  return toTexture(c, true, [30, 40]);
}

/** Clay roof tiles in courses (Kerala roofs). */
function tiles(size: number) {
  const [c, g] = canvas(size);
  g.fillStyle = "#7A2E1A";
  g.fillRect(0, 0, size, size);
  const rows = 10;
  for (let r = 0; r < rows; r++) {
    const y = (r * size) / rows;
    for (let k = 0; k < 8; k++) {
      const x = ((k + (r % 2) * 0.5) * size) / 8;
      const grad = g.createLinearGradient(x, y, x + size / 8, y);
      grad.addColorStop(0, "#5A1E10");
      grad.addColorStop(0.5, "#A04A2A");
      grad.addColorStop(1, "#5A1E10");
      g.fillStyle = grad;
      g.fillRect(x + 1, y + 1, size / 8 - 2, size / rows - 2);
    }
  }
  return toTexture(c, true, [3, 2]);
}

/** Thatch for the houseboat's roof: dry palm leaf in rows. */
function thatch(size: number) {
  const rand = seeded(411);
  const [c, g] = canvas(size);
  g.fillStyle = "#8A6A3A";
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 900; i++) {
    g.strokeStyle = `rgba(${150 + rand() * 60},${110 + rand() * 50},${50 + rand() * 30},0.7)`;
    g.lineWidth = 1 + rand();
    const x = rand() * size;
    const y = rand() * size;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 2 + rand() * 4, y + 10 + rand() * 14);
    g.stroke();
  }
  return toTexture(c, true, [4, 2]);
}

/** Palm trunk: grey-brown with rings. */
function palmBark(size: number) {
  const [c, g] = canvas(size / 4, size);
  const w = size / 4;
  g.fillStyle = "#6E5A44";
  g.fillRect(0, 0, w, size);
  for (let y = 0; y < size; y += 6) {
    g.fillStyle = y % 12 ? "rgba(40,30,20,0.45)" : "rgba(160,140,110,0.4)";
    g.fillRect(0, y, w, 2);
  }
  return toTexture(c, true, [3, 6]);
}

export function makeBackwatersTextures(size: number) {
  return {
    sky: skyGradient(
      size,
      [
        [0, "#1E1A40"],
        [0.3, "#4A2E62"],
        [0.42, "#9A5A7A"],
        [0.48, "#F2A070"],
        [0.5, "#FFD2A0"],
        [0.52, "#5A5A6A"],
        [1, "#1A2A2E"],
      ],
      26,
      421
    ),
    water: waterTexture(size, 423, ["#2A4A5A", "#4A6A7A"], "rgba(255,200,160,A)"),
    path: laterite(size, [1.4, 40]),
    wall: laterite(size, [3, 1]),
    grass: grass(size, "#2E5A2A", 425),
    tiles: tiles(size),
    thatch: thatch(size),
    bark: palmBark(size),
  };
}

/* ------------------------------------------------------------------ */
/* Seaside Sunset                                                      */
/* ------------------------------------------------------------------ */

/** The sunset sky, with the sun sitting on the horizon (the dome's equator). */
function sunsetSky(size: number) {
  const w = size;
  const [c, g] = canvas(w, size);
  const grad = g.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, "#1A1640");
  grad.addColorStop(0.22, "#3E2A66");
  grad.addColorStop(0.36, "#8A3E78");
  grad.addColorStop(0.43, "#D8607A");
  grad.addColorStop(0.475, "#FF946A");
  grad.addColorStop(0.5, "#FFD09A");
  grad.addColorStop(0.52, "#4A3A5E");
  grad.addColorStop(1, "#24223E");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, size);
  // The sun, low over the sea: at u = 0.75 (straight ahead, down -z).
  const sx = w * 0.75;
  const sy = size * 0.485;
  const glow = g.createRadialGradient(sx, sy, 0, sx, sy, size * 0.07);
  glow.addColorStop(0, "rgba(255,246,214,1)");
  glow.addColorStop(0.28, "rgba(255,214,150,0.95)");
  glow.addColorStop(1, "rgba(255,140,100,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, w, size);
  // A few soft clouds lit from below
  const rand = seeded(431);
  for (let i = 0; i < 14; i++) {
    g.fillStyle = `rgba(255,${170 + rand() * 50},${150 + rand() * 40},0.25)`;
    g.beginPath();
    g.ellipse(rand() * w, size * (0.32 + rand() * 0.12), 20 + rand() * 60, 3 + rand() * 4, 0, 0, Math.PI * 2);
    g.fill();
  }
  const tex = toTexture(c, true);
  return tex;
}

function sand(size: number) {
  const rand = seeded(433);
  const [c, g] = canvas(size);
  g.fillStyle = "#D8B48A";
  g.fillRect(0, 0, size, size);
  grain(g, size, size, rand, 4, "rgba(255,240,210,0.45)", "rgba(120,90,60,0.3)");
  // Wind ripples
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = "rgba(150,110,70,0.25)";
    g.lineWidth = 1.5;
    const y = rand() * size;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(size * 0.3, y - 4, size * 0.6, y + 4, size, y);
    g.stroke();
  }
  return toTexture(c, true, [20, 30]);
}

export function makeSeasideTextures(size: number) {
  return {
    sky: sunsetSky(size),
    sea: waterTexture(size, 435, ["#3A3A6A", "#6A5A8A"], "rgba(255,190,150,A)"),
    sand: sand(size),
  };
}

/* ------------------------------------------------------------------ */
/* Beach Mandap                                                        */
/* ------------------------------------------------------------------ */

/** Golden hour: blue overhead, lilac and rose, then a wide band of gold
 * where a big sun sits just above the sea. */
function goldenSky(size: number) {
  const w = size;
  const [c, g] = canvas(w, size);
  const grad = g.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, "#2E4A8A");
  grad.addColorStop(0.2, "#5A62A8");
  grad.addColorStop(0.33, "#A87AAE");
  grad.addColorStop(0.42, "#E890A0");
  grad.addColorStop(0.47, "#FFB27A");
  grad.addColorStop(0.5, "#FFE6A8");
  grad.addColorStop(0.52, "#6A7AA8");
  grad.addColorStop(1, "#2A3A6A");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, size);
  const sx = w * 0.75;
  const sy = size * 0.478;
  const glow = g.createRadialGradient(sx, sy, 0, sx, sy, size * 0.12);
  glow.addColorStop(0, "rgba(255,252,230,1)");
  glow.addColorStop(0.14, "rgba(255,236,170,1)");
  glow.addColorStop(0.4, "rgba(255,190,120,0.55)");
  glow.addColorStop(1, "rgba(255,150,110,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, w, size);
  // Long clouds, gold underneath, rose above
  const rand = seeded(451);
  for (let i = 0; i < 22; i++) {
    const y = size * (0.24 + rand() * 0.2);
    g.fillStyle = y > size * 0.38 ? `rgba(255,${200 + rand() * 40},${150 + rand() * 40},0.32)` : `rgba(${230 + rand() * 25},170,200,0.22)`;
    g.beginPath();
    g.ellipse(rand() * w, y, 30 + rand() * 90, 2.5 + rand() * 4, 0, 0, Math.PI * 2);
    g.fill();
  }
  return toTexture(c, true);
}

export function makeBeachTextures(size: number) {
  return {
    sky: goldenSky(size),
    sea: waterTexture(size, 453, ["#1E5E86", "#3A88A6"], "rgba(255,226,170,A)"),
    sand: sand(size),
  };
}

/* ------------------------------------------------------------------ */
/* Mughal Garden                                                       */
/* ------------------------------------------------------------------ */

/** Night sky with stars and a crescent moon low ahead. */
function nightSky(size: number) {
  const w = size;
  const rand = seeded(441);
  const [c, g] = canvas(w, size);
  const grad = g.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, "#04080E");
  grad.addColorStop(0.35, "#0A1A2A");
  grad.addColorStop(0.48, "#1A3440");
  grad.addColorStop(0.52, "#0A1A18");
  grad.addColorStop(1, "#060C0C");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, size);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(255,255,${220 + rand() * 35},${0.3 + rand() * 0.7})`;
    const s = rand() < 0.08 ? 2 : 1;
    g.fillRect(rand() * w, rand() * size * 0.46, s, s);
  }
  // The crescent, ahead and a little up: cut on its own canvas, so only
  // the crescent (not the cut-out disc) lands on the sky.
  const mx = w * 0.73;
  const my = size * 0.36;
  const r = size * 0.014;
  const halo = g.createRadialGradient(mx, my, 0, mx, my, r * 6);
  halo.addColorStop(0, "rgba(255,248,220,0.3)");
  halo.addColorStop(1, "rgba(255,248,220,0)");
  g.fillStyle = halo;
  g.fillRect(mx - r * 6, my - r * 6, r * 12, r * 12);
  const [mc, m] = canvas(Math.ceil(r * 3), Math.ceil(r * 3));
  m.fillStyle = "#FFF6D8";
  m.beginPath();
  m.arc(r * 1.5, r * 1.5, r, 0, Math.PI * 2);
  m.fill();
  m.globalCompositeOperation = "destination-out";
  m.beginPath();
  m.arc(r * 1.95, r * 1.35, r * 0.88, 0, Math.PI * 2);
  m.fill();
  g.drawImage(mc, mx - r * 1.5, my - r * 1.5);
  return toTexture(c, true);
}

/** Red sandstone with white marble inlay: a border and a star pattern. */
function inlaidSandstone(size: number) {
  const rand = seeded(443);
  const [c, g] = canvas(size);
  g.fillStyle = "#A44A32";
  g.fillRect(0, 0, size, size);
  grain(g, size, size, rand, 2, "rgba(230,140,110,0.3)", "rgba(60,20,10,0.35)");
  g.strokeStyle = "rgba(244,238,226,0.7)";
  g.lineWidth = size / 90;
  g.strokeRect(size * 0.06, size * 0.06, size * 0.88, size * 0.88);
  g.fillStyle = "rgba(244,238,226,0.75)";
  const star = (cx: number, cy: number, r: number) => {
    g.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rr = i % 2 ? r * 0.45 : r;
      g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    g.closePath();
    g.fill();
  };
  star(size / 2, size / 2, size * 0.12);
  return toTexture(c, true);
}

function marble(size: number) {
  const rand = seeded(445);
  const [c, g] = canvas(size);
  g.fillStyle = "#F6F2EA";
  g.fillRect(0, 0, size, size);
  grain(g, size, size, rand, 1, "rgba(255,255,255,0.5)", "rgba(160,150,130,0.25)");
  return toTexture(c, true, [2, 2]);
}

/** A pale stone walk between the beds. */
function walk(size: number) {
  const rand = seeded(447);
  const [c, g] = canvas(size);
  g.fillStyle = "#CFC4AE";
  g.fillRect(0, 0, size, size);
  grain(g, size, size, rand, 2, "rgba(255,255,255,0.3)", "rgba(90,80,60,0.3)");
  g.strokeStyle = "rgba(90,70,50,0.5)";
  g.lineWidth = size / 160;
  for (let i = 0; i <= 4; i++) {
    g.beginPath();
    g.moveTo(0, (i * size) / 4);
    g.lineTo(size, (i * size) / 4);
    g.stroke();
  }
  return toTexture(c, true, [1, 30]);
}

/** Flower beds: dark lawn with rows of red and white blooms. */
function parterre(size: number) {
  const rand = seeded(449);
  const [c, g] = canvas(size);
  g.fillStyle = "#1E3A22";
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 600; i++) {
    g.fillStyle = rand() > 0.5 ? "rgba(200,50,50,0.85)" : "rgba(250,245,235,0.85)";
    g.beginPath();
    g.arc(rand() * size, rand() * size, 1 + rand() * 1.6, 0, Math.PI * 2);
    g.fill();
  }
  return toTexture(c, true, [3, 20]);
}

export function makeMughalTextures(size: number) {
  return {
    sky: nightSky(size),
    sandstone: inlaidSandstone(size),
    marble: marble(size),
    pool: waterTexture(size, 451, ["#0E2A32", "#1A4A52"], "rgba(255,230,180,A)"),
    walk: walk(size),
    parterre: parterre(size),
    grass: grass(size, "#1A3420", 453),
  };
}
