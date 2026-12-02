"use client";

import { useLayoutEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { seeded } from "../textures";
import { flameRef, tmp, useInstances, type CommonMats, type Item, type V3 } from "./kit";

/**
 * Props shared by the newer 3D worlds (mandapam, backwaters, seaside,
 * mughal garden): a sky dome, banana and coconut trees, a mango-leaf
 * thoranam, the Kerala nilavilakku, cypress trees, an onion dome and a
 * flock of seabirds. Built from simple geometry, instanced where repeated.
 */

/** A big inside-out sphere painted with the world's sky (never fogged). */
export function SkyDome({ map, radius = 110 }: { map: THREE.Texture; radius?: number }) {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, fog: false, depthWrite: false }), [map]);
  return (
    <mesh material={mat} renderOrder={-1}>
      <sphereGeometry args={[radius, 32, 16]} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* Leaves                                                              */
/* ------------------------------------------------------------------ */

/** A long leaf blade along +y, `w` wide and `h` long, with a pointed tip. */
export function bladeGeometry(w: number, h: number, segments = 6) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(w * 0.6, h * 0.15, w * 0.5, h * 0.75, 0, h);
  s.bezierCurveTo(-w * 0.5, h * 0.75, -w * 0.6, h * 0.15, 0, 0);
  return new THREE.ShapeGeometry(s, segments);
}

/** A mango leaf hanging tip-down from y = 0 (for the thoranam). */
export function mangoLeafGeometry() {
  const g = bladeGeometry(0.11, 0.34, 5);
  g.rotateZ(Math.PI);
  return g;
}

/** Points along a sagging rope from a to b. */
function along(a: V3, b: V3, n: number, sag: number): V3[] {
  return Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag, a[2] + (b[2] - a[2]) * t];
  });
}

/** A thoranam from a to b: mango leaves hanging from a rope, with a
 * marigold between every pair. Returns leaf and flower transforms. */
export function thoranam(a: V3, b: V3, leaves: number, sag = 0.12): { leaves: Item[]; flowers: Item[] } {
  const pts = along(a, b, leaves, sag);
  const rand = seeded(Math.round(a[0] * 31 + a[2] * 17 + leaves));
  return {
    leaves: pts.map((p) => ({ p, r: [0, (rand() - 0.5) * 0.5, (rand() - 0.5) * 0.25] })),
    flowers: pts.filter((_, i) => i % 2 === 1).map((p) => ({ p: [p[0], p[1] - 0.04, p[2] + 0.01] })),
  };
}

/* ------------------------------------------------------------------ */
/* Trees                                                               */
/* ------------------------------------------------------------------ */

export interface Planted {
  p: V3;
  scale: number;
  /** Turn about y, so no two trees look the same. */
  turn: number;
}

/** Banana trees: a ringed trunk and big drooping leaves (instanced). */
export function BananaTrees({ trees, trunk, leaf }: { trees: Planted[]; trunk: THREE.Material; leaf: THREE.Material }) {
  // A broad blade arching over: bent back along its length.
  const blade = useMemo(() => {
    const g = bladeGeometry(0.7, 2.4, 10);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      pos.setZ(i, 0.2 * y * y);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const trunks = useMemo<Item[]>(() => trees.map((t) => ({ p: [t.p[0], 1.1 * t.scale, t.p[2]], s: [t.scale, t.scale, t.scale] })), [trees]);
  // (Leaves start at the top of the trunk, 2.2 m up at scale 1.)
  const leaves = useMemo<Item[]>(
    () =>
      trees.flatMap((t) =>
        Array.from({ length: 7 }, (_, i): Item => {
          const a = t.turn + (i / 7) * Math.PI * 2;
          const droop = 0.25 + (i % 3) * 0.18;
          return {
            p: [t.p[0], 2.15 * t.scale, t.p[2]],
            r: [0, a, droop],
            s: [t.scale, t.scale * (0.85 + (i % 2) * 0.25), t.scale],
          };
        })
      ),
    [trees]
  );
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const leafRef = useRef<THREE.InstancedMesh>(null);
  useInstances(trunkRef, trunks);
  useFannedInstances(leafRef, leaves);
  return (
    <>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, trunks.length]} material={trunk}>
        <cylinderGeometry args={[0.13, 0.2, 2.2, 8]} />
      </instancedMesh>
      <instancedMesh ref={leafRef} args={[undefined, undefined, leaves.length]} material={leaf} geometry={blade} />
    </>
  );
}

/** Like useInstances, but each item turns about y and then leans outwards
 * (r = [_, turn, lean]) — so blades fan round a trunk and arch over. */
function useFannedInstances(ref: React.RefObject<THREE.InstancedMesh | null>, items: Item[]) {
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    tmp.rotation.order = "YXZ";
    items.forEach((it, i) => {
      tmp.position.set(...it.p);
      tmp.rotation.set(it.r?.[2] ?? 0, it.r?.[1] ?? 0, 0);
      tmp.scale.set(...(it.s ?? [1, 1, 1]));
      tmp.updateMatrix();
      mesh.setMatrixAt(i, tmp.matrix);
    });
    tmp.rotation.order = "XYZ";
    mesh.instanceMatrix.needsUpdate = true;
  }, [ref, items]);
}

/** Coconut palms: a curved, ringed trunk and a crown of arching fronds.
 * Fronds sway a little in the breeze unless `still`. */
export function Palms({
  trees,
  trunk,
  frond,
  still,
}: {
  trees: Planted[];
  trunk: THREE.Material;
  frond: THREE.Material;
  still: boolean;
}) {
  const trunks = useMemo(
    () =>
      trees.map((t) => {
        const lean = 0.9 * t.scale;
        const h = 6.5 * t.scale;
        const dx = Math.cos(t.turn) * lean;
        const dz = Math.sin(t.turn) * lean;
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(t.p[0], 0, t.p[2]),
          new THREE.Vector3(t.p[0] + dx * 0.2, h * 0.55, t.p[2] + dz * 0.2),
          new THREE.Vector3(t.p[0] + dx, h, t.p[2] + dz)
        );
        return { geo: new THREE.TubeGeometry(curve, 10, 0.17 * t.scale, 7, false), top: curve.getPoint(1) };
      }),
    [trees]
  );
  // A frond: a long thin blade, arched by bending its vertices downwards.
  const frondGeo = useMemo(() => {
    const g = bladeGeometry(0.55, 3.2, 10);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      pos.setZ(i, -0.12 * y * y);
    }
    g.rotateX(-Math.PI / 2 + 0.35);
    g.computeVertexNormals();
    return g;
  }, []);
  const fronds = useMemo(
    () =>
      trunks.flatMap(({ top }, k) =>
        Array.from({ length: 9 }, (_, i) => ({
          at: top,
          yaw: trees[k].turn + (i / 9) * Math.PI * 2,
          s: trees[k].scale * (0.85 + (i % 3) * 0.12),
          phase: k * 1.7 + i,
        }))
      ),
    [trunks, trees]
  );
  const ref = useRef<THREE.InstancedMesh>(null);
  const done = useRef(false);
  useFrame((frame) => {
    const mesh = ref.current;
    if (!mesh || (still && done.current)) return;
    done.current = true;
    const t = still ? 0 : frame.clock.elapsedTime;
    fronds.forEach((f, i) => {
      tmp.position.copy(f.at);
      tmp.rotation.order = "YXZ";
      tmp.rotation.set(Math.sin(t * 0.8 + f.phase) * 0.05, f.yaw, 0);
      tmp.scale.set(f.s, f.s, f.s);
      tmp.updateMatrix();
      mesh.setMatrixAt(i, tmp.matrix);
    });
    tmp.rotation.order = "XYZ";
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      {trunks.map((t, i) => (
        <mesh key={i} geometry={t.geo} material={trunk} />
      ))}
      <instancedMesh ref={ref} args={[undefined, undefined, fronds.length]} material={frond} geometry={frondGeo} frustumCulled={false} />
    </>
  );
}

/** Tall dark cypress trees (Mughal gardens). */
export function Cypresses({ at, material }: { at: Item[]; material: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useInstances(ref, at);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, at.length]} material={material}>
      <sphereGeometry args={[0.7, 10, 12]} />
    </instancedMesh>
  );
}

/* ------------------------------------------------------------------ */
/* Lamps                                                               */
/* ------------------------------------------------------------------ */

/** The Kerala nilavilakku: a tall brass lamp, five flames round its bowl. */
export function Nilavilakku({
  position,
  mats,
  flames,
  scale = 1,
}: {
  position: V3;
  mats: CommonMats;
  flames: MutableRefObject<THREE.Object3D[]>;
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh material={mats.gold} position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.36, 0.42, 0.1, 18]} />
      </mesh>
      <mesh material={mats.gold} position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.16, 0.3, 0.14, 14]} />
      </mesh>
      <mesh material={mats.gold} position={[0, 0.85, 0]}>
        <cylinderGeometry args={[0.045, 0.07, 1.3, 10]} />
      </mesh>
      {[0.5, 0.95].map((y) => (
        <mesh key={y} material={mats.gold} position={[0, y, 0]}>
          <sphereGeometry args={[0.09, 10, 8]} />
        </mesh>
      ))}
      <mesh material={mats.gold} position={[0, 1.55, 0]}>
        <cylinderGeometry args={[0.32, 0.12, 0.12, 18]} />
      </mesh>
      {Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <mesh key={i} material={mats.flame} position={[Math.cos(a) * 0.28, 1.7, Math.sin(a) * 0.28]} ref={flameRef(flames)}>
            <coneGeometry args={[0.04, 0.16, 6]} />
          </mesh>
        );
      })}
      {/* The bird finial */}
      <mesh material={mats.gold} position={[0, 1.78, 0]}>
        <coneGeometry args={[0.05, 0.22, 8]} />
      </mesh>
    </group>
  );
}

/** Flame positions of a nilavilakku at `p` (for the halo layer). */
export function nilavilakkuFlames(p: V3, scale = 1): number[] {
  return Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * Math.PI * 2;
    return [p[0] + Math.cos(a) * 0.28 * scale, p[1] + 1.76 * scale, p[2] + Math.sin(a) * 0.28 * scale];
  }).flat();
}

/* ------------------------------------------------------------------ */
/* Domes                                                               */
/* ------------------------------------------------------------------ */

/** An onion dome, radius r at its widest, standing on y = 0 (lathe). */
export function onionDomeGeometry(r: number, h: number) {
  const pts: THREE.Vector2[] = [];
  const n = 24;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    // Swells out past the drum, then draws in to a slender tip.
    const w = r * (0.82 + 0.38 * Math.sin(Math.PI * Math.min(1, t * 1.35))) * Math.pow(1 - t, 0.9);
    pts.push(new THREE.Vector2(Math.max(0.001, w), t * h));
  }
  return new THREE.LatheGeometry(pts, 28);
}

/* ------------------------------------------------------------------ */
/* Seabirds                                                            */
/* ------------------------------------------------------------------ */

/** A small flock gliding in wide circles, wings beating now and then. */
export function Seabirds({ count, material, still, center }: { count: number; material: THREE.Material; still: boolean; center: V3 }) {
  const wing = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.3, 0.12, 0.7, -0.04);
    s.quadraticCurveTo(0.32, 0.02, 0, -0.06);
    return new THREE.ShapeGeometry(s, 6);
  }, []);
  const birds = useMemo(() => {
    const rand = seeded(907);
    return Array.from({ length: count }, () => ({ r: 8 + rand() * 10, h: 9 + rand() * 6, speed: 0.08 + rand() * 0.06, phase: rand() * 6.3 }));
  }, [count]);
  const group = useRef<THREE.Group>(null);
  useFrame((frame) => {
    const g = group.current;
    if (!g) return;
    const t = still ? 0 : frame.clock.elapsedTime;
    g.children.forEach((b, i) => {
      const d = birds[i];
      const a = d.phase + t * d.speed;
      b.position.set(center[0] + Math.cos(a) * d.r, d.h + Math.sin(t * 0.5 + i) * 0.4, center[2] + Math.sin(a) * d.r);
      b.rotation.y = -a;
      const flap = Math.sin(t * 6 + i) > 0.6 ? Math.sin(t * 14 + i) * 0.5 : 0.15;
      b.children[0].rotation.z = flap;
      b.children[1].rotation.z = -flap;
    });
  });
  return (
    <group ref={group}>
      {birds.map((_, i) => (
        <group key={i}>
          <mesh geometry={wing} material={material} />
          <mesh geometry={wing} material={material} scale={[-1, 1, 1]} />
        </group>
      ))}
    </group>
  );
}
