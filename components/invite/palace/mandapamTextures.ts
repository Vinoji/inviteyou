import { canvas, grain, seeded, toTexture, veins } from "./textures";

/**
 * Procedural textures for Kalyana Mandapam 3D (a Tamil wedding hall):
 * polished marble floor, a red runner, a rangoli, draped fabric walls, a
 * pleated canopy ceiling, the cream-and-maroon entrance facade and the
 * stage backdrop. Painted on canvases at load, like the other worlds.
 */

/** Cream marble tiles with a thin maroon joint. One tile = 2 × 2 m. */
function marble(size: number) {
  const rand = seeded(301);
  const [c, g] = canvas(size);
  g.fillStyle = "#EFE4D2";
  g.fillRect(0, 0, size, size);
  veins(g, size, size, rand, 10, "rgba(150,120,90,0.5)");
  grain(g, size, size, rand, 1, "rgba(255,255,255,0.4)", "rgba(120,90,60,0.2)");
  g.strokeStyle = "rgba(110,30,30,0.6)";
  g.lineWidth = size / 160;
  g.strokeRect(0, 0, size, size);
  return { map: toTexture(c, true, [20, 60]) };
}

/** The red runner down the aisle: gold borders, small paisleys. */
function runner(size: number) {
  const [c, g] = canvas(size / 2, size);
  const w = size / 2;
  g.fillStyle = "#8E1B22";
  g.fillRect(0, 0, w, size);
  g.fillStyle = "#D4A017";
  g.fillRect(0, 0, w * 0.07, size);
  g.fillRect(w * 0.93, 0, w * 0.07, size);
  g.fillStyle = "#6A1018";
  g.fillRect(w * 0.1, 0, w * 0.03, size);
  g.fillRect(w * 0.87, 0, w * 0.03, size);
  // Paisleys, alternating sides
  for (let i = 0; i < 6; i++) {
    const y = (i + 0.5) * (size / 6);
    const x = i % 2 ? w * 0.62 : w * 0.38;
    g.fillStyle = "#E8B84A";
    g.beginPath();
    g.ellipse(x, y, w * 0.07, w * 0.1, i % 2 ? 0.5 : -0.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#8E1B22";
    g.beginPath();
    g.arc(x, y + w * 0.02, w * 0.03, 0, Math.PI * 2);
    g.fill();
  }
  return { map: toTexture(c, true, [1, 12]) };
}

/** A round rangoli: rings of coloured petals around a lotus. */
function rangoli(size: number) {
  const [c, g] = canvas(size);
  const cx = size / 2;
  g.clearRect(0, 0, size, size);
  const rings: [number, number, string, string][] = [
    [0.46, 24, "#F28C1B", "#F7C531"],
    [0.38, 18, "#C0392B", "#F28C1B"],
    [0.29, 14, "#2E86AB", "#7FD1F0"],
    [0.2, 10, "#7B2D8E", "#E07BD0"],
    [0.12, 8, "#F7C531", "#FFF7E6"],
  ];
  for (const [rad, n, a, b] of rings) {
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2;
      g.save();
      g.translate(cx + Math.cos(ang) * rad * size * 0.85, cx + Math.sin(ang) * rad * size * 0.85);
      g.rotate(ang + Math.PI / 2);
      g.fillStyle = i % 2 ? a : b;
      g.beginPath();
      g.ellipse(0, 0, size * 0.025, size * 0.06, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }
  g.strokeStyle = "#FFFFFF";
  g.lineWidth = size / 120;
  for (const rad of [0.47, 0.34, 0.16]) {
    g.beginPath();
    g.arc(cx, cx, rad * size, 0, Math.PI * 2);
    g.stroke();
  }
  g.fillStyle = "#FFF7E6";
  g.beginPath();
  g.arc(cx, cx, size * 0.05, 0, Math.PI * 2);
  g.fill();
  return { map: toTexture(c, true) };
}

/** Draped fabric: cream pleats with a maroon-and-gold valance on top. */
function drape(size: number) {
  const [c, g] = canvas(size);
  const grad = g.createLinearGradient(0, 0, size, 0);
  const folds = 10;
  for (let i = 0; i <= folds; i++) {
    grad.addColorStop(i / folds, i % 2 ? "#E8D9BE" : "#FFF6E4");
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  // Valance: maroon swags with a gold edge
  g.fillStyle = "#7A1420";
  g.fillRect(0, 0, size, size * 0.1);
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.ellipse((i + 0.5) * (size / 4), size * 0.1, size / 8, size * 0.07, 0, 0, Math.PI);
    g.fill();
  }
  g.strokeStyle = "#D4A017";
  g.lineWidth = size / 100;
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.ellipse((i + 0.5) * (size / 4), size * 0.1, size / 8, size * 0.07, 0, 0, Math.PI);
    g.stroke();
  }
  return { map: toTexture(c, true, [8, 1]) };
}

/** Pleated fabric canopy for the ceiling: folds radiating from a rosette. */
function canopy(size: number) {
  const [c, g] = canvas(size);
  g.fillStyle = "#F6EAD2";
  g.fillRect(0, 0, size, size);
  const cx = size / 2;
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    g.strokeStyle = i % 2 ? "rgba(160,120,80,0.35)" : "rgba(255,255,255,0.6)";
    g.lineWidth = size / 60;
    g.beginPath();
    g.moveTo(cx, cx);
    g.lineTo(cx + Math.cos(a) * size, cx + Math.sin(a) * size);
    g.stroke();
  }
  g.fillStyle = "#D4A017";
  g.beginPath();
  g.arc(cx, cx, size * 0.08, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#7A1420";
  g.lineWidth = size / 50;
  g.strokeRect(0, 0, size, size);
  return { map: toTexture(c, true, [2, 10]) };
}

/** The entrance facade: cream plaster in panels, a maroon dado and gold bands. */
function facade(size: number) {
  const rand = seeded(311);
  const [c, g] = canvas(size);
  g.fillStyle = "#EADBC0";
  g.fillRect(0, 0, size, size);
  grain(g, size, size, rand, 1, "rgba(255,255,255,0.35)", "rgba(120,90,60,0.15)");
  // Panels
  g.strokeStyle = "rgba(150,110,60,0.45)";
  g.lineWidth = size / 140;
  for (let x = 0; x < 4; x++) {
    g.strokeRect(x * (size / 4) + size * 0.03, size * 0.18, size / 4 - size * 0.06, size * 0.55);
  }
  // Dado and bands
  g.fillStyle = "#7A1420";
  g.fillRect(0, size * 0.8, size, size * 0.2);
  g.fillStyle = "#D4A017";
  g.fillRect(0, size * 0.78, size, size * 0.025);
  g.fillRect(0, size * 0.06, size, size * 0.025);
  return { map: toTexture(c, true, [3, 1]) };
}

/** Stage backdrop: deep red silk with a gold mandala and border. */
function backdrop(size: number) {
  const [c, g] = canvas(size);
  const grad = g.createRadialGradient(size / 2, size * 0.45, size * 0.05, size / 2, size * 0.45, size * 0.7);
  grad.addColorStop(0, "#B0252E");
  grad.addColorStop(1, "#4A0A12");
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size * 0.45;
  g.strokeStyle = "#E8B84A";
  for (let ring = 1; ring <= 4; ring++) {
    const r = ring * size * 0.07;
    const n = 8 + ring * 4;
    g.lineWidth = size / 220;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      g.beginPath();
      g.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, size * 0.018, size * 0.04, a + Math.PI / 2, 0, Math.PI * 2);
      g.stroke();
    }
  }
  g.lineWidth = size / 80;
  g.strokeRect(size * 0.04, size * 0.04, size * 0.92, size * 0.92);
  return { map: toTexture(c, true) };
}

export function makeMandapamTextures(size: number) {
  return {
    marble: marble(size),
    runner: runner(size),
    rangoli: rangoli(size),
    drape: drape(size),
    canopy: canopy(size),
    facade: facade(size),
    backdrop: backdrop(size),
  };
}
