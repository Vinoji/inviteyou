"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { makeBeachTextures } from "../outdoorTextures";
import { seeded } from "../textures";
import { flameRef, garland, useDisposeMaterials, useInstances, type Item, type V3, type WorldDef, type WorldProps } from "./kit";
import { Palms, Seabirds, SkyDome, type Planted } from "./props";
import BeachCouple from "./BeachCouple";

/**
 * Beach Mandap 3D: golden hour on the sand. Sheer blush curtains part
 * inside a ring arch of roses; a white aisle edged with marigolds runs
 * between flower stands and peach-covered chairs with gold sashes, under
 * strands of string lights hung from bamboo poles, to a draped mandap at
 * the water's edge hung with marigold strings. The sea rolls in under a
 * big low sun, foam slides up the sand, sky lanterns drift over the water
 * and seabirds circle. A tap anywhere lets a new sky lantern go from where
 * it lands. (The painted layer over all this is BeachOverlay.)
 */

const SHORE_Z = -54;
const MANDAP_Z = -46;
const AISLE_END = -43;
const STRAND_Z = [-4, -10, -16, -22, -28, -34, -40];
const POLE_X = 4.6;
const STAND_Z = Array.from({ length: 8 }, (_, i) => -3 - i * 5);
const ROW_Z = Array.from({ length: 11 }, (_, i) => -6 - i * 2.2);
const SEAT_X = [1.9, 2.6, 3.3];
const TORCH_Z = [-7, -19, -31];
const LANTERNS = 18;
const RING_FROM = -0.28 * Math.PI;
const RING_TO = 1.28 * Math.PI;
const ROSES = ["#C8283C", "#F28C9A", "#FFFFFF", "#F8B4A0", "#E2475A", "#FCE4E0"];
const MARIGOLD = ["#F7C531", "#F28C1B", "#F7C531", "#FFB020"];

/** A sky lantern in flight. */
interface Lantern {
  p: THREE.Vector3;
  v: number;
  sway: number;
  life: number;
  max: number;
}

/** A soft warm glow, for the lanterns. */
function glowSprite() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,226,160,0.95)");
  grad.addColorStop(0.35, "rgba(255,170,80,0.45)");
  grad.addColorStop(1, "rgba(255,140,60,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function useBeachMaterials(size: number) {
  const mats = useMemo(() => {
    const tx = makeBeachTextures(size);
    tx.sea.repeat.set(12, 5);
    return {
      sky: tx.sky,
      sea: new THREE.MeshStandardMaterial({ map: tx.sea, roughness: 0.12, metalness: 0.4, emissive: "#2A3A5A", emissiveIntensity: 0.45 }),
      glint: new THREE.MeshBasicMaterial({ color: "#FFD9A0", transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
      sand: new THREE.MeshStandardMaterial({ map: tx.sand, roughness: 0.95 }),
      wet: new THREE.MeshStandardMaterial({ color: "#A88A6A", roughness: 0.25, metalness: 0.25, transparent: true, opacity: 0.6 }),
      foam: new THREE.MeshBasicMaterial({ color: "#FFF8F0", transparent: true, opacity: 0.6, depthWrite: false }),
      foam2: new THREE.MeshBasicMaterial({ color: "#FFF8F0", transparent: true, opacity: 0.3, depthWrite: false }),
      runner: new THREE.MeshStandardMaterial({ color: "#FFFDF8", roughness: 0.85 }),
      white: new THREE.MeshStandardMaterial({ color: "#FBF6EE", roughness: 0.5 }),
      ivory: new THREE.MeshStandardMaterial({ color: "#FFF4E4", roughness: 0.45, metalness: 0.05 }),
      peach: new THREE.MeshStandardMaterial({ color: "#F6C9B4", roughness: 0.75 }),
      sash: new THREE.MeshStandardMaterial({ color: "#E8A33A", roughness: 0.35, metalness: 0.6 }),
      curtain: new THREE.MeshStandardMaterial({ color: "#FFE4DC", roughness: 0.8, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }),
      drape: new THREE.MeshStandardMaterial({ color: "#F7B8A8", roughness: 0.8, transparent: true, opacity: 0.78, side: THREE.DoubleSide, emissive: "#5A2A2A", emissiveIntensity: 0.2 }),
      drapeLight: new THREE.MeshStandardMaterial({ color: "#FFF0E6", roughness: 0.8, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }),
      bamboo: new THREE.MeshStandardMaterial({ color: "#A0784A", roughness: 0.75 }),
      wire: new THREE.MeshBasicMaterial({ color: "#3A2E2A" }),
      bulb: new THREE.MeshBasicMaterial({ color: "#FFE2A0" }),
      bloom: new THREE.MeshStandardMaterial({ roughness: 0.7 }),
      leaf: new THREE.MeshStandardMaterial({ color: "#3E7A4A", roughness: 0.8, flatShading: true }),
      bark: new THREE.MeshStandardMaterial({ color: "#7A6650", roughness: 0.9 }),
      frond: new THREE.MeshStandardMaterial({ color: "#3A6E44", roughness: 0.8, side: THREE.DoubleSide, flatShading: true }),
      bird: new THREE.MeshBasicMaterial({ color: "#2A2A44", side: THREE.DoubleSide }),
      paper: new THREE.MeshStandardMaterial({ color: "#FFB866", emissive: "#FF9A3A", emissiveIntensity: 1.3, roughness: 0.6, transparent: true, side: THREE.DoubleSide }),
      halo: new THREE.SpriteMaterial({ map: glowSprite(), color: "#FFFFFF", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    };
  }, [size]);
  useDisposeMaterials(mats as unknown as Record<string, THREE.Material>);
  return mats;
}

/** A sheet of fabric hung between two points: a plane bent into a sag. */
function swagGeometry(width: number, drop: number, sag: number, belly: number) {
  const g = new THREE.PlaneGeometry(width, drop, 24, 6);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = x / width + 0.5;
    const curve = Math.sin(Math.PI * u);
    // the lower edge sags more than the top; folds run across
    const v = (drop / 2 - y) / drop;
    pos.setY(i, y - curve * sag * (0.4 + v));
    pos.setZ(i, curve * belly * (0.3 + v) + Math.sin(u * Math.PI * 8) * 0.03 * v);
  }
  g.computeVertexNormals();
  return g;
}

function BeachArchitecture({ mats, budget, still, flames, doorL, doorR, addLight, registerTap }: WorldProps) {
  const bm = useBeachMaterials(budget.tex);
  const dense = budget.lights > 0;

  /* ---------------- the ring arch of roses at the entrance ---------------- */
  const RING_Y = 2.35;
  const RING_R = 2.2;
  const ring = useMemo(() => new THREE.TorusGeometry(RING_R, 0.07, 6, 64, RING_TO - RING_FROM), []);
  const roses = useMemo<{ items: Item[]; colors: string[] }>(() => {
    const rand = seeded(701);
    const items: Item[] = [];
    const colors: string[] = [];
    const n = dense ? 260 : 150;
    for (let i = 0; i < n; i++) {
      const a = RING_FROM + rand() * (RING_TO - RING_FROM);
      // fuller at the shoulders, like a real arch
      const thick = 0.18 + 0.22 * Math.abs(Math.sin(a * 1.0 + 0.6));
      const rr = RING_R + (rand() - 0.5) * thick * 1.6;
      const s = 0.8 + rand() * 0.9;
      items.push({ p: [Math.cos(a) * rr, RING_Y + Math.sin(a) * rr, (rand() - 0.5) * thick], s: [s, s, s] });
      colors.push(ROSES[Math.floor(rand() * ROSES.length)]);
    }
    return { items, colors };
  }, [dense]);
  const ringLeaves = useMemo<Item[]>(() => {
    const rand = seeded(703);
    return Array.from({ length: dense ? 90 : 50 }, () => {
      const a = RING_FROM + rand() * (RING_TO - RING_FROM);
      const rr = RING_R + (rand() - 0.5) * 0.5;
      return { p: [Math.cos(a) * rr, RING_Y + Math.sin(a) * rr, (rand() - 0.5) * 0.3] as V3, r: [rand() * 3, rand() * 3, rand() * 3] as V3, s: [1, 0.4, 1.6] as V3 };
    });
  }, [dense]);

  /* ---------------- the aisle ---------------- */
  const marigolds = useMemo<{ items: Item[]; colors: string[] }>(() => {
    const step = dense ? 0.11 : 0.2;
    const items: Item[] = [];
    const colors: string[] = [];
    let k = 0;
    for (let z = -1; z > AISLE_END; z -= step) {
      for (const x of [-0.86, 0.86]) {
        items.push({ p: [x, 0.06, z] });
        colors.push(MARIGOLD[k++ % MARIGOLD.length]);
      }
    }
    return { items, colors };
  }, [dense]);
  const petals = useMemo<{ items: Item[]; colors: string[] }>(() => {
    const rand = seeded(707);
    const n = dense ? 260 : 120;
    const items: Item[] = Array.from({ length: n }, () => ({ p: [(rand() - 0.5) * 1.4, 0.02, -1 - rand() * 41] as V3, r: [-Math.PI / 2, 0, rand() * 6] as V3 }));
    return { items, colors: items.map((_, i) => ROSES[i % ROSES.length]) };
  }, [dense]);

  /* Flower stands either side: a slim white stand and a ball of blooms */
  const stands = useMemo<Item[]>(() => STAND_Z.flatMap((z) => [-1.25, 1.25].map((x) => ({ p: [x, 0.55, z] as V3 }))), []);
  const standBlooms = useMemo<{ items: Item[]; colors: string[] }>(() => {
    const rand = seeded(709);
    const items: Item[] = [];
    const colors: string[] = [];
    stands.forEach((st) => {
      for (let i = 0; i < (dense ? 26 : 14); i++) {
        const th = rand() * Math.PI * 2;
        const ph = Math.acos(2 * rand() - 1);
        const r = 0.28 + rand() * 0.06;
        const s = 0.9 + rand() * 0.5;
        items.push({ p: [st.p[0] + Math.sin(ph) * Math.cos(th) * r, 1.28 + Math.cos(ph) * r * 0.8, st.p[2] + Math.sin(ph) * Math.sin(th) * r], s: [s, s, s] });
        colors.push(ROSES[Math.floor(rand() * ROSES.length)]);
      }
    });
    return { items, colors };
  }, [stands, dense]);

  /* Chairs in peach covers with gold sashes */
  const seats = useMemo<Item[]>(() => ROW_Z.flatMap((z) => SEAT_X.flatMap((x) => [-x, x].map((cx) => ({ p: [cx, 0.46, z] as V3 })))), []);
  const backs = useMemo<Item[]>(() => seats.map((s) => ({ p: [s.p[0], 0.98, s.p[2] + 0.22] })), [seats]);
  const skirts = useMemo<Item[]>(() => seats.map((s) => ({ p: [s.p[0], 0.23, s.p[2]] })), [seats]);
  const sashes = useMemo<Item[]>(() => seats.map((s) => ({ p: [s.p[0], 0.9, s.p[2] + 0.255] })), [seats]);

  /* ---------------- string lights ---------------- */
  const strands = useMemo(() => {
    const across = STRAND_Z.map((z) => garland([-POLE_X, 3.35, z], [POLE_X, 3.35, z], dense ? 34 : 20, 0.75));
    const along = [-1, 1].flatMap((side) =>
      STRAND_Z.slice(0, -1).map((z, i) => garland([side * POLE_X, 3.35, z], [side * POLE_X, 3.35, STRAND_Z[i + 1]], dense ? 14 : 8, 0.35))
    );
    return [...across, ...along];
  }, [dense]);
  const bulbs = useMemo<Item[]>(() => strands.flatMap((s) => s.map((p) => ({ p: [p[0], p[1] - 0.06, p[2]] as V3 }))), [strands]);
  const wires = useMemo(
    () => strands.map((s) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(s.map((p) => new THREE.Vector3(...p))), 24, 0.008, 3, false)),
    [strands]
  );
  useEffect(() => () => wires.forEach((w) => w.dispose()), [wires]);

  /* ---------------- the mandap at the water's edge ---------------- */
  const PX = 2.6;
  const PZ = 1.8;
  const pillars: V3[] = [
    [-PX, 0, MANDAP_Z + PZ],
    [PX, 0, MANDAP_Z + PZ],
    [-PX, 0, MANDAP_Z - PZ],
    [PX, 0, MANDAP_Z - PZ],
  ];
  const swagFront = useMemo(() => swagGeometry(PX * 2 + 0.4, 0.9, 0.35, 0.25), []);
  const swagSide = useMemo(() => swagGeometry(PZ * 2 + 0.4, 0.9, 0.3, 0.2), []);
  const canopy = useMemo(() => new THREE.ConeGeometry(Math.hypot(PX, PZ) + 0.4, 1.5, 4, 1, true), []);
  /* Garlands wound up the pillars */
  const pillarBlooms = useMemo<{ items: Item[]; colors: string[] }>(() => {
    const items: Item[] = [];
    const colors: string[] = [];
    pillars.forEach(([x, , z], k) => {
      for (let i = 0; i < (dense ? 70 : 36); i++) {
        const t = i / (dense ? 70 : 36);
        const a = t * Math.PI * 10 + k;
        items.push({ p: [x + Math.cos(a) * 0.13, 0.4 + t * 3.4, z + Math.sin(a) * 0.13] });
        colors.push(i % 3 === 0 ? "#FFFFFF" : MARIGOLD[i % MARIGOLD.length]);
      }
    });
    return { items, colors };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dense]);
  /* Marigold strings hanging from the front beam, jasmine at the ends */
  const strings = useMemo<{ items: Item[]; colors: string[] }>(() => {
    const rand = seeded(713);
    const items: Item[] = [];
    const colors: string[] = [];
    const n = dense ? 19 : 11;
    for (let i = 0; i < n; i++) {
      const x = -PX + 0.2 + (i / (n - 1)) * (PX * 2 - 0.4);
      const len = 0.9 + Math.abs(Math.sin(i * 0.7)) * 0.7 + rand() * 0.2;
      const beads = Math.round(len / 0.085);
      for (let b = 0; b < beads; b++) {
        items.push({ p: [x, 3.75 - b * 0.085, MANDAP_Z + PZ + 0.05] });
        colors.push(b === beads - 1 ? "#FFFFFF" : MARIGOLD[(i + b) % MARIGOLD.length]);
      }
    }
    return { items, colors };
  }, [dense]);
  /* Big flower bunches at the mandap's feet and the corners of the canopy */
  const bunches = useMemo<{ items: Item[]; colors: string[] }>(() => {
    const rand = seeded(717);
    const items: Item[] = [];
    const colors: string[] = [];
    const at: [V3, number][] = [
      ...pillars.map((p) => [[p[0], 3.9, p[2]] as V3, 0.45] as [V3, number]),
      [[-PX - 0.2, 0.5, MANDAP_Z + PZ + 0.2], 0.5],
      [[PX + 0.2, 0.5, MANDAP_Z + PZ + 0.2], 0.5],
      [[-1.2, 0.45, AISLE_END + 0.2], 0.4],
      [[1.2, 0.45, AISLE_END + 0.2], 0.4],
    ];
    at.forEach(([c, r]) => {
      for (let i = 0; i < (dense ? 34 : 18); i++) {
        const s = 0.9 + rand() * 0.8;
        items.push({ p: [c[0] + (rand() - 0.5) * r * 2, c[1] + (rand() - 0.5) * r * 1.4, c[2] + (rand() - 0.5) * r * 1.4], s: [s, s, s] });
        colors.push(ROSES[Math.floor(rand() * ROSES.length)]);
      }
    });
    return { items, colors };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dense]);

  const palms = useMemo<Planted[]>(() => {
    const rand = seeded(719);
    return [-1, 1].flatMap((side) =>
      [-3, -15, -27, -39, -50].map((z) => ({ p: [side * (8 + rand() * 4), 0, z + rand() * 3] as V3, scale: 0.95 + rand() * 0.45, turn: side > 0 ? -0.3 + rand() * 0.6 : Math.PI - 0.3 + rand() * 0.6 }))
    );
  }, []);

  /* ---------------- instanced meshes ---------------- */
  const roseRef = useRef<THREE.InstancedMesh>(null);
  const ringLeafRef = useRef<THREE.InstancedMesh>(null);
  const marigoldRef = useRef<THREE.InstancedMesh>(null);
  const petalRef = useRef<THREE.InstancedMesh>(null);
  const standRef = useRef<THREE.InstancedMesh>(null);
  const standBloomRef = useRef<THREE.InstancedMesh>(null);
  const seatRef = useRef<THREE.InstancedMesh>(null);
  const backRef = useRef<THREE.InstancedMesh>(null);
  const skirtRef = useRef<THREE.InstancedMesh>(null);
  const sashRef = useRef<THREE.InstancedMesh>(null);
  const bulbRef = useRef<THREE.InstancedMesh>(null);
  const pillarBloomRef = useRef<THREE.InstancedMesh>(null);
  const stringRef = useRef<THREE.InstancedMesh>(null);
  const bunchRef = useRef<THREE.InstancedMesh>(null);
  useInstances(roseRef, roses.items, roses.colors);
  useInstances(ringLeafRef, ringLeaves);
  useInstances(marigoldRef, marigolds.items, marigolds.colors);
  useInstances(petalRef, petals.items, petals.colors);
  useInstances(standRef, stands);
  useInstances(standBloomRef, standBlooms.items, standBlooms.colors);
  useInstances(seatRef, seats);
  useInstances(backRef, backs);
  useInstances(skirtRef, skirts);
  useInstances(sashRef, sashes);
  useInstances(bulbRef, bulbs);
  useInstances(pillarBloomRef, pillarBlooms.items, pillarBlooms.colors);
  useInstances(stringRef, strings.items, strings.colors);
  useInstances(bunchRef, bunches.items, bunches.colors);

  /* ---------------- the sea: low swells across a grid ---------------- */
  const seaGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(260, 150, dense ? 64 : 24, dense ? 36 : 12);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [dense]);
  const seaMesh = useRef<THREE.Mesh>(null);
  const seaBase = useMemo(() => Float32Array.from(seaGeo.attributes.position.array), [seaGeo]);
  useEffect(() => () => seaGeo.dispose(), [seaGeo]);

  /* ---------------- sky lanterns ---------------- */
  const lanternRefs = useRef<(THREE.Group | null)[]>([]);
  const sim = useRef<{ lanterns: Lantern[]; next: number; clock: number }>({ lanterns: [], next: 0, clock: 0 });
  useEffect(() => {
    const rand = seeded(721);
    // A few already aloft over the sea, the rest wait for taps.
    sim.current.lanterns = Array.from({ length: LANTERNS }, (_, i) => {
      const aloft = i < 7;
      return {
        p: new THREE.Vector3((rand() - 0.5) * 30, aloft ? 3 + rand() * 14 : -50, SHORE_Z - 8 - rand() * 30),
        v: 0.35 + rand() * 0.25,
        sway: rand() * 6,
        life: aloft ? rand() * 30 : 0,
        max: aloft ? 1e9 : 0,
      };
    });
    sim.current.next = 7;
  }, []);
  useEffect(() => {
    registerTap((ray) => {
      const s = sim.current;
      // Where the tap meets the sand or sea, else a point ahead in the air
      const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const hit = new THREE.Vector3();
      const at = ray.ray.intersectPlane(ground, hit) && hit.distanceTo(ray.ray.origin) < 40 ? hit : ray.ray.at(14, new THREE.Vector3());
      const l = s.lanterns[s.next];
      l.p.set(at.x, Math.max(at.y, 1.2), at.z);
      l.v = 0.55 + Math.random() * 0.3;
      l.life = 0;
      l.max = 16;
      s.next = 7 + ((s.next - 7 + 1) % (LANTERNS - 7));
    });
  }, [registerTap]);

  /* ---------------- motion ---------------- */
  const foam = useRef<THREE.Mesh>(null);
  const foam2 = useRef<THREE.Mesh>(null);
  const glint = useRef<THREE.Mesh>(null);
  const drapes = useRef<THREE.Group>(null);
  const curtains = useRef<THREE.Group>(null);
  useFrame((frame, rawDelta) => {
    if (still) return;
    const delta = Math.min(rawDelta, 0.1);
    const t = frame.clock.elapsedTime;
    bm.sea.map?.offset.set((t * 0.004) % 1, (t * 0.025) % 1);
    // Swells, only when the device can afford the grid
    if (dense && seaMesh.current) {
      const pos = seaMesh.current.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = seaBase[i * 3];
        const z = seaBase[i * 3 + 2];
        pos.setY(i, Math.sin(x * 0.12 + t * 0.9) * 0.14 + Math.sin(z * 0.2 - t * 1.3) * 0.18);
      }
      pos.needsUpdate = true;
    }
    if (foam.current) {
      const k = (Math.sin(t * 0.55) + 1) / 2;
      foam.current.position.z = SHORE_Z + 1.6 - k * 1.8;
      (foam.current.material as THREE.MeshBasicMaterial).opacity = 0.2 + k * 0.5;
    }
    if (foam2.current) {
      const k = (Math.sin(t * 0.55 + 2.2) + 1) / 2;
      foam2.current.position.z = SHORE_Z - 2 - k * 1.2;
      (foam2.current.material as THREE.MeshBasicMaterial).opacity = 0.1 + k * 0.3;
    }
    if (glint.current) (glint.current.material as THREE.MeshBasicMaterial).opacity = 0.42 + Math.sin(t * 2.3) * 0.08 + Math.sin(t * 5.1) * 0.05;
    drapes.current?.children.forEach((d, i) => {
      d.rotation.x = Math.sin(t * 1.1 + i) * 0.05;
    });
    curtains.current?.children.forEach((d, i) => {
      d.rotation.z = Math.sin(t * 0.8 + i * 1.7) * 0.03;
    });
    // Bulbs twinkle as a whole, gently
    bm.bulb.color.setRGB(1, 0.86 + Math.sin(t * 3) * 0.04, 0.6 + Math.sin(t * 2.1) * 0.05);
    // Sky lanterns rise, sway and fade out high up
    const s = sim.current;
    s.lanterns.forEach((l, i) => {
      const g = lanternRefs.current[i];
      if (!g) return;
      if (l.max <= 0) {
        g.visible = false;
        return;
      }
      l.life += delta;
      l.p.y += l.v * delta;
      if (l.max > 1e8 && l.p.y > 24) l.p.y = 2;
      const left = l.max > 1e8 ? 1 : Math.max(0, 1 - Math.max(0, l.life - (l.max - 3)) / 3);
      if (left <= 0) {
        l.max = 0;
        g.visible = false;
        return;
      }
      g.visible = true;
      g.position.set(l.p.x + Math.sin(t * 0.5 + l.sway) * 0.4, l.p.y, l.p.z);
      g.rotation.y = t * 0.3 + l.sway;
      const grow = l.max > 1e8 ? 1 : Math.min(1, l.life / 0.6);
      g.scale.setScalar(grow * left);
    });
  });

  return (
    <>
      <SkyDome map={bm.sky} />
      {/* Sand, the wet edge, foam lines, the sea and the sun's path on it */}
      <mesh material={bm.sand} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -20]}>
        <planeGeometry args={[130, 70]} />
      </mesh>
      <mesh material={bm.wet} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, SHORE_Z + 1]}>
        <planeGeometry args={[130, 4.5]} />
      </mesh>
      <mesh ref={foam} material={bm.foam} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, SHORE_Z + 1]}>
        <planeGeometry args={[130, 0.7]} />
      </mesh>
      <mesh ref={foam2} material={bm.foam2} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, SHORE_Z - 2]}>
        <planeGeometry args={[130, 0.4]} />
      </mesh>
      <mesh ref={seaMesh} geometry={seaGeo} material={bm.sea} position={[0, -0.05, SHORE_Z - 75]} />
      <mesh ref={glint} material={bm.glint} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, SHORE_Z - 60]}>
        <planeGeometry args={[5, 110]} />
      </mesh>

      {/* The ring arch of roses, with sheer curtains that part */}
      <mesh geometry={ring} material={bm.sash} position={[0, RING_Y, 0]} rotation={[0, 0, RING_FROM]} />
      {[-1, 1].map((s) => (
        <mesh key={s} material={bm.sash} position={[s * RING_R * Math.cos(RING_FROM), (RING_Y + RING_R * Math.sin(RING_FROM)) / 2, 0]}>
          <cylinderGeometry args={[0.06, 0.08, RING_Y + RING_R * Math.sin(RING_FROM), 8]} />
        </mesh>
      ))}
      <instancedMesh ref={roseRef} args={[undefined, undefined, roses.items.length]} material={bm.bloom}>
        <icosahedronGeometry args={[0.1, 0]} />
      </instancedMesh>
      <instancedMesh ref={ringLeafRef} args={[undefined, undefined, ringLeaves.length]} material={bm.leaf}>
        <octahedronGeometry args={[0.09, 0]} />
      </instancedMesh>
      <group ref={curtains}>
        <group ref={doorL} position={[-1.7, 0, 0.12]}>
          <mesh material={bm.curtain} position={[0.85, 2, 0]}>
            <planeGeometry args={[1.7, 4]} />
          </mesh>
        </group>
        <group ref={doorR} position={[1.7, 0, 0.12]} scale={[-1, 1, 1]}>
          <mesh material={bm.curtain} position={[0.85, 2, 0]}>
            <planeGeometry args={[1.7, 4]} />
          </mesh>
        </group>
      </group>

      {/* The aisle: white runner, marigold edges, petals, flower stands */}
      <mesh material={bm.runner} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, (AISLE_END - 1) / 2]}>
        <planeGeometry args={[1.6, -AISLE_END - 1]} />
      </mesh>
      <instancedMesh ref={marigoldRef} args={[undefined, undefined, marigolds.items.length]} material={bm.bloom}>
        <icosahedronGeometry args={[0.065, 0]} />
      </instancedMesh>
      <instancedMesh ref={petalRef} args={[undefined, undefined, petals.items.length]} material={bm.bloom}>
        <circleGeometry args={[0.045, 6]} />
      </instancedMesh>
      <instancedMesh ref={standRef} args={[undefined, undefined, stands.length]} material={bm.white}>
        <cylinderGeometry args={[0.03, 0.12, 1.1, 8]} />
      </instancedMesh>
      <instancedMesh ref={standBloomRef} args={[undefined, undefined, standBlooms.items.length]} material={bm.bloom}>
        <icosahedronGeometry args={[0.085, 0]} />
      </instancedMesh>

      {/* Chairs */}
      <instancedMesh ref={seatRef} args={[undefined, undefined, seats.length]} material={bm.peach}>
        <boxGeometry args={[0.55, 0.1, 0.52]} />
      </instancedMesh>
      <instancedMesh ref={backRef} args={[undefined, undefined, backs.length]} material={bm.peach}>
        <boxGeometry args={[0.55, 0.95, 0.07]} />
      </instancedMesh>
      <instancedMesh ref={skirtRef} args={[undefined, undefined, skirts.length]} material={bm.peach}>
        <boxGeometry args={[0.56, 0.46, 0.5]} />
      </instancedMesh>
      <instancedMesh ref={sashRef} args={[undefined, undefined, sashes.length]} material={bm.sash}>
        <boxGeometry args={[0.57, 0.12, 0.02]} />
      </instancedMesh>

      {/* String lights on bamboo poles */}
      {STRAND_Z.flatMap((z) =>
        [-POLE_X, POLE_X].map((x) => (
          <mesh key={`${x}${z}`} material={bm.bamboo} position={[x, 1.75, z]}>
            <cylinderGeometry args={[0.045, 0.06, 3.5, 6]} />
          </mesh>
        ))
      )}
      {wires.map((w, i) => (
        <mesh key={i} geometry={w} material={bm.wire} />
      ))}
      <instancedMesh ref={bulbRef} args={[undefined, undefined, bulbs.length]} material={bm.bulb}>
        <sphereGeometry args={[0.04, 6, 4]} />
      </instancedMesh>

      {/* Tiki torches further out */}
      {TORCH_Z.flatMap((z) =>
        [-6.4, 6.4].map((x) => (
          <group key={`${x}${z}`} position={[x, 0, z]}>
            <mesh material={bm.bamboo} position={[0, 1, 0]}>
              <cylinderGeometry args={[0.04, 0.05, 2, 6]} />
            </mesh>
            <mesh material={bm.bamboo} position={[0, 2.05, 0]}>
              <cylinderGeometry args={[0.09, 0.06, 0.2, 8]} />
            </mesh>
            <mesh material={mats.flame} position={[0, 2.3, 0]} ref={flameRef(flames)}>
              <coneGeometry args={[0.08, 0.3, 8]} />
            </mesh>
          </group>
        ))
      )}
      {budget.lights >= 2 &&
        [TORCH_Z[0], TORCH_Z[2]].map((z, i) => <pointLight key={z} ref={addLight} position={[i ? 6.4 : -6.4, 2.4, z]} color="#FFB060" distance={12} decay={2} />)}

      {/* The mandap: platform, garlanded pillars, draped canopy, hanging marigolds */}
      <mesh material={bm.ivory} position={[0, 0.15, MANDAP_Z]}>
        <boxGeometry args={[PX * 2 + 1.2, 0.3, PZ * 2 + 1.2]} />
      </mesh>
      <mesh material={bm.sash} position={[0, 0.31, MANDAP_Z]}>
        <boxGeometry args={[PX * 2 + 1.26, 0.03, PZ * 2 + 1.26]} />
      </mesh>
      {pillars.map(([x, , z]) => (
        <mesh key={`${x}${z}`} material={bm.white} position={[x, 2.1, z]}>
          <cylinderGeometry args={[0.1, 0.12, 3.8, 10]} />
        </mesh>
      ))}
      {/* beams */}
      {[MANDAP_Z + PZ, MANDAP_Z - PZ].map((z) => (
        <mesh key={z} material={bm.white} position={[0, 3.98, z]}>
          <boxGeometry args={[PX * 2 + 0.3, 0.12, 0.12]} />
        </mesh>
      ))}
      {[-PX, PX].map((x) => (
        <mesh key={x} material={bm.white} position={[x, 3.98, MANDAP_Z]}>
          <boxGeometry args={[0.12, 0.12, PZ * 2 + 0.3]} />
        </mesh>
      ))}
      <mesh geometry={canopy} material={bm.drapeLight} position={[0, 4.75, MANDAP_Z]} rotation={[0, Math.PI / 4, 0]} />
      <group ref={drapes}>
        <mesh geometry={swagFront} material={bm.drape} position={[0, 3.55, MANDAP_Z + PZ + 0.08]} />
        <mesh geometry={swagFront} material={bm.drape} position={[0, 3.55, MANDAP_Z - PZ - 0.08]} rotation={[0, Math.PI, 0]} />
        <mesh geometry={swagSide} material={bm.drape} position={[-PX - 0.08, 3.55, MANDAP_Z]} rotation={[0, -Math.PI / 2, 0]} />
        <mesh geometry={swagSide} material={bm.drape} position={[PX + 0.08, 3.55, MANDAP_Z]} rotation={[0, Math.PI / 2, 0]} />
      </group>
      {/* tied-back drapes down the front pillars */}
      {[-1, 1].map((s) => (
        <mesh key={s} material={bm.drapeLight} position={[s * (PX - 0.15), 2.1, MANDAP_Z + PZ + 0.1]} rotation={[0, 0, s * -0.06]}>
          <planeGeometry args={[0.55, 3.7]} />
        </mesh>
      ))}
      {/* a sheer backdrop and two gold chairs for the couple */}
      <mesh material={bm.drapeLight} position={[0, 2.1, MANDAP_Z - PZ + 0.05]}>
        <planeGeometry args={[PX * 2, 3.7]} />
      </mesh>
      {[-0.55, 0.55].map((x) => (
        <group key={x} position={[x, 0.3, MANDAP_Z - 0.4]}>
          <mesh material={bm.sash} position={[0, 0.45, 0]}>
            <boxGeometry args={[0.6, 0.1, 0.55]} />
          </mesh>
          <mesh material={bm.sash} position={[0, 0.95, -0.25]}>
            <boxGeometry args={[0.6, 1, 0.08]} />
          </mesh>
          <mesh material={bm.drape} position={[0, 0.5, 0]}>
            <boxGeometry args={[0.56, 0.06, 0.5]} />
          </mesh>
        </group>
      ))}
      <instancedMesh ref={pillarBloomRef} args={[undefined, undefined, pillarBlooms.items.length]} material={bm.bloom}>
        <icosahedronGeometry args={[0.06, 0]} />
      </instancedMesh>
      <instancedMesh ref={stringRef} args={[undefined, undefined, strings.items.length]} material={bm.bloom}>
        <icosahedronGeometry args={[0.05, 0]} />
      </instancedMesh>
      <instancedMesh ref={bunchRef} args={[undefined, undefined, bunches.items.length]} material={bm.bloom}>
        <icosahedronGeometry args={[0.1, 0]} />
      </instancedMesh>
      {budget.lights >= 4 && <pointLight ref={addLight} position={[0, 3.2, MANDAP_Z + 3]} color="#FFC890" distance={12} decay={2} />}

      <Palms trees={palms} trunk={bm.bark} frond={bm.frond} still={still} />

      {/* Sky lanterns */}
      {Array.from({ length: LANTERNS }, (_, i) => (
        <group
          key={i}
          visible={false}
          ref={(g) => {
            lanternRefs.current[i] = g;
          }}
        >
          <mesh material={bm.paper}>
            <cylinderGeometry args={[0.22, 0.16, 0.42, 8, 1, true]} />
          </mesh>
          <sprite material={bm.halo} scale={[1.6, 1.6, 1]} />
        </group>
      ))}

      {/* The couple, walking down the aisle as the guest scrolls */}
      <BeachCouple start={6} end={AISLE_END + 1} still={still} />

      <Seabirds count={8} material={bm.bird} still={still} center={[0, 0, -60]} />
    </>
  );
}

const halos: number[] = [];
TORCH_Z.forEach((z) => [-6.4, 6.4].forEach((x) => halos.push(x, 2.35, z)));

const smallHalos: number[] = [];
STRAND_Z.forEach((z) => garland([-POLE_X, 3.29, z], [POLE_X, 3.29, z], 9, 0.75).forEach((p) => smallHalos.push(...p)));

export const beachWorld: WorldDef = {
  Architecture: BeachArchitecture,
  halos,
  smallHalos,
  light: {
    ambient: "#F2D2C0",
    ambientIntensity: 0.55,
    sky: "#A0A8D8",
    ground: "#E0B890",
    moon: "#FFE2B8",
    warm: "#FFB070",
    fog: [30, 130],
  },
  petals: ["#F28C9A", "#FFFFFF", "#F7C531"],
};
