"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { makeMandapamTextures } from "../mandapamTextures";
import { seeded } from "../textures";
import {
  BrassLamp,
  GateDoors,
  PILLAR_Z,
  doorLeaf,
  flameRef,
  garland,
  gatewayWall,
  useDisposeMaterials,
  useInstances,
  type Item,
  type V3,
  type WorldDef,
  type WorldProps,
} from "./kit";
import { BananaTrees, Nilavilakku, mangoLeafGeometry, nilavilakkuFlames, thoranam, type Planted } from "./props";

/**
 * Kalyana Mandapam 3D: a Tamil wedding hall on the evening of the wedding.
 * A cream-and-maroon entrance with banana trees, a mango-leaf thoranam and
 * strings of marigold; inside, white pillars wound with marigold and
 * jasmine, a red runner between rows of red chairs, brass lamps and a
 * fabric canopy; and at the end the manavarai stage — a floral arch on a
 * red backdrop, the oonjal swing, tall kuthuvilakku lamps, the homam fire
 * and a rangoli at its steps.
 */

const PILLAR_X = 3.4;
const LAMP_Z = [-5, -13, -21, -29, -37];
const STAGE_Z = -50;
const STAGE_TOP = 0.6;
const CHAIR_Z = Array.from({ length: 13 }, (_, i) => -5 - i * 2.3);
const CHAIR_X = [1.9, 2.65, 4.2, 4.95, 5.7];
const MARIGOLD = ["#F28C1B", "#F7C531", "#E2541B", "#F28C1B"];
const JASMINE = "#FFF8EC";

function useMandapamMaterials(size: number) {
  const mats = useMemo(() => {
    const tx = makeMandapamTextures(size);
    // The facade's UVs are in metres: one texture across 6 m, up its 7.2 m.
    tx.facade.map.repeat.set(1 / 6, 1 / 7.2);
    return {
      marble: new THREE.MeshStandardMaterial({ map: tx.marble.map, roughness: 0.25, metalness: 0.05 }),
      runner: new THREE.MeshStandardMaterial({ map: tx.runner.map, roughness: 0.9 }),
      rangoli: new THREE.MeshBasicMaterial({ map: tx.rangoli.map, transparent: true, depthWrite: false }),
      drape: new THREE.MeshStandardMaterial({ map: tx.drape.map, roughness: 0.9, side: THREE.DoubleSide }),
      canopy: new THREE.MeshStandardMaterial({ map: tx.canopy.map, roughness: 0.9, side: THREE.DoubleSide }),
      facade: new THREE.MeshStandardMaterial({ map: tx.facade.map, roughness: 0.8 }),
      backdrop: new THREE.MeshStandardMaterial({ map: tx.backdrop.map, roughness: 0.6, emissive: "#3A0A10", emissiveIntensity: 0.4 }),
      pillar: new THREE.MeshStandardMaterial({ color: "#FBF4E6", roughness: 0.35 }),
      maroon: new THREE.MeshStandardMaterial({ color: "#7A1420", roughness: 0.6 }),
      velvet: new THREE.MeshStandardMaterial({ color: "#9E1C26", roughness: 0.85 }),
      chairFrame: new THREE.MeshStandardMaterial({ color: "#D9B45A", roughness: 0.35, metalness: 0.6 }),
      teak: new THREE.MeshStandardMaterial({ color: "#6A3A1A", roughness: 0.5 }),
      brick: new THREE.MeshStandardMaterial({ color: "#9A4A2A", roughness: 0.9 }),
      stage: new THREE.MeshStandardMaterial({ color: "#F1E6D2", roughness: 0.4 }),
      flower: new THREE.MeshStandardMaterial({ roughness: 0.75 }),
      leaf: new THREE.MeshStandardMaterial({ color: "#2F7A32", roughness: 0.7, side: THREE.DoubleSide }),
      bananaLeaf: new THREE.MeshStandardMaterial({ color: "#3E8E3A", roughness: 0.7, side: THREE.DoubleSide, flatShading: true }),
      bananaTrunk: new THREE.MeshStandardMaterial({ color: "#7FA24A", roughness: 0.8 }),
      fire: new THREE.MeshBasicMaterial({ color: "#FF9A3A" }),
    };
  }, [size]);
  useDisposeMaterials(mats);
  return mats;
}

/** Flowers wound round a pillar from the floor to its capital. */
function pillarWreaths(x: number, z: number, n: number): Item[] {
  return Array.from({ length: n }, (_, i) => {
    const t = i / n;
    const a = t * Math.PI * 2 * 5;
    return { p: [x + Math.cos(a) * 0.36, 0.3 + t * 4.4, z + Math.sin(a) * 0.36] };
  });
}

function MandapamArchitecture({ mats, budget, still, flames, doorL, doorR, addLight }: WorldProps) {
  const mm = useMandapamMaterials(budget.tex);
  const leaf = useMemo(() => doorLeaf(2, 4.6, "flat"), []);
  const front = useMemo(() => gatewayWall(18, 7.2, 2, 4.6, 1, "flat"), []);
  const mango = useMemo(() => mangoLeafGeometry(), []);
  const dense = budget.lights > 0;

  /* Pillars, wound with marigold and jasmine */
  const pillarItems = useMemo<Item[]>(() => PILLAR_Z.flatMap((z) => [-PILLAR_X, PILLAR_X].map((x) => ({ p: [x, 2.3, z] }))), []);
  const capItems = useMemo<Item[]>(() => pillarItems.map((it) => ({ p: [it.p[0], 4.75, it.p[2]] })), [pillarItems]);

  /* Every flower in the hall: pillar wreaths, swags between pillars, the
     entrance arch and the stage arch — one instanced mesh. */
  const flowers = useMemo(() => {
    const items: Item[] = [];
    const colors: string[] = [];
    const add = (pts: V3[], palette: string[]) =>
      pts.forEach((p, i) => {
        items.push({ p });
        colors.push(palette[i % palette.length]);
      });
    pillarItems.forEach((pl) => add(pillarWreaths(pl.p[0], pl.p[2], dense ? 60 : 34).map((i) => i.p), [MARIGOLD[0], JASMINE, MARIGOLD[1]]));
    PILLAR_Z.forEach((z) => add(garland([-PILLAR_X, 4.8, z], [PILLAR_X, 4.8, z], dense ? 46 : 26, 0.8), [...MARIGOLD, JASMINE]));
    [-PILLAR_X, PILLAR_X].forEach((x) =>
      PILLAR_Z.slice(0, -1).forEach((z, i) => add(garland([x, 4.6, z], [x, 4.6, PILLAR_Z[i + 1]], dense ? 16 : 10, 0.55), [JASMINE, MARIGOLD[0]]))
    );
    // Entrance: an arch of flowers round the doorway
    const arch: V3[] = Array.from({ length: dense ? 40 : 24 }, (_, i) => {
      const a = (i / ((dense ? 40 : 24) - 1)) * Math.PI;
      return [Math.cos(a) * 2.5, 4.7 + Math.sin(a) * 1.6, 0.62];
    });
    add(arch, ["#E2541B", "#F7C531", JASMINE, "#C0392B"]);
    // Hanging marigold strings either side of the door
    [-2.35, -2.15, 2.15, 2.35].forEach((x) =>
      add(Array.from({ length: 14 }, (_, i): V3 => [x, 4.6 - i * 0.28, 0.66]), [MARIGOLD[0], MARIGOLD[1]])
    );
    // Stage: a floral arch on the backdrop, and columns of flowers
    const stageArch: V3[] = Array.from({ length: dense ? 56 : 32 }, (_, i) => {
      const a = (i / ((dense ? 56 : 32) - 1)) * Math.PI;
      return [Math.cos(a) * 3.3, STAGE_TOP + 3.3 + Math.sin(a) * 2.2, STAGE_Z - 4.6];
    });
    add(stageArch, ["#C0392B", "#F28C1B", JASMINE, "#F7C531", "#E05A7A"]);
    [-3.3, 3.3].forEach((x) => add(Array.from({ length: 18 }, (_, i): V3 => [x, STAGE_TOP + 0.2 + i * 0.18, STAGE_Z - 4.6]), [JASMINE, "#C0392B"]));
    // Swags along the stage front
    add(garland([-6, 5.4, STAGE_Z + 4.4], [6, 5.4, STAGE_Z + 4.4], dense ? 44 : 26, 0.9), [...MARIGOLD, JASMINE]);
    return { items, colors };
  }, [pillarItems, dense]);

  /* Mango-leaf thoranams: over the entrance, across the hall, over the stage */
  const thoranams = useMemo(() => {
    const parts = [
      thoranam([-2.6, 4.75, 0.7], [2.6, 4.75, 0.7], 26, 0.06),
      ...[-11, -27].map((z) => thoranam([-PILLAR_X, 4.95, z], [PILLAR_X, 4.95, z], 30, 0.25)),
      thoranam([-6, 5.6, STAGE_Z + 4.45], [6, 5.6, STAGE_Z + 4.45], 52, 0.1),
    ];
    return { leaves: parts.flatMap((p) => p.leaves), flowers: parts.flatMap((p) => p.flowers) };
  }, []);

  /* Chairs either side of the runner */
  const seats = useMemo<Item[]>(() => CHAIR_Z.flatMap((z) => CHAIR_X.flatMap((x) => [-x, x].map((cx) => ({ p: [cx, 0.48, z] as V3 })))), []);
  const backs = useMemo<Item[]>(() => seats.map((s) => ({ p: [s.p[0], 0.95, s.p[2] + 0.23] })), [seats]);
  const legs = useMemo<Item[]>(() => seats.map((s) => ({ p: [s.p[0], 0.23, s.p[2]] })), [seats]);

  /* Banana trees at the entrance and the stage */
  const bananas = useMemo<Planted[]>(
    () => [
      { p: [-3.3, 0, 1.3], scale: 1.25, turn: 0.3 },
      { p: [3.3, 0, 1.3], scale: 1.25, turn: 1.1 },
      { p: [-5.6, STAGE_TOP, STAGE_Z + 3.8], scale: 1.1, turn: 0.7 },
      { p: [5.6, STAGE_TOP, STAGE_Z + 3.8], scale: 1.1, turn: 2.1 },
    ],
    []
  );

  const pillarRef = useRef<THREE.InstancedMesh>(null);
  const capRef = useRef<THREE.InstancedMesh>(null);
  const flowerRef = useRef<THREE.InstancedMesh>(null);
  const leafRef = useRef<THREE.InstancedMesh>(null);
  const budRef = useRef<THREE.InstancedMesh>(null);
  const seatRef = useRef<THREE.InstancedMesh>(null);
  const backRef = useRef<THREE.InstancedMesh>(null);
  const legRef = useRef<THREE.InstancedMesh>(null);
  useInstances(pillarRef, pillarItems);
  useInstances(capRef, capItems);
  useInstances(flowerRef, flowers.items, flowers.colors);
  useInstances(leafRef, thoranams.leaves);
  useInstances(budRef, thoranams.flowers, MARIGOLD);
  useInstances(seatRef, seats);
  useInstances(backRef, backs);
  useInstances(legRef, legs);

  /* The oonjal swings gently; the homam fire dances. */
  const swing = useRef<THREE.Group>(null);
  const fire = useRef<THREE.Group>(null);
  useFrame((frame) => {
    if (still) return;
    const t = frame.clock.elapsedTime;
    if (swing.current) swing.current.rotation.x = Math.sin(t * 0.9) * 0.08;
    if (fire.current)
      fire.current.children.forEach((f, i) => {
        f.scale.y = 1 + Math.sin(t * 9 + i * 1.7) * 0.25;
        f.rotation.z = Math.sin(t * 5 + i) * 0.12;
      });
  });

  const stageFlames = useMemo(() => {
    const rand = seeded(331);
    return Array.from({ length: 11 }, () => ({ x: (rand() - 0.5) * 0.5, z: (rand() - 0.5) * 0.5, h: 0.3 + rand() * 0.35 }));
  }, []);

  return (
    <>
      {/* Floor, runner, rangoli at the entrance and before the stage */}
      <mesh material={mm.marble} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -25]}>
        <planeGeometry args={[40, 120]} />
      </mesh>
      <mesh material={mm.runner} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -22]}>
        <planeGeometry args={[2.2, 44]} />
      </mesh>
      <mesh material={mm.rangoli} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 3]}>
        <planeGeometry args={[2.6, 2.6]} />
      </mesh>
      <mesh material={mm.rangoli} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, STAGE_Z + 6.2]}>
        <planeGeometry args={[3.4, 3.4]} />
      </mesh>

      {/* The entrance */}
      <mesh geometry={front} material={mm.facade} position={[0, 0, -0.5]} />
      <mesh material={mm.maroon} position={[0, 7.35, 0]}>
        <boxGeometry args={[18.6, 0.3, 1.4]} />
      </mesh>
      {[-2.15, 2.15].map((x) => (
        <mesh key={x} material={mats.gold} position={[x, 2.3, 0.52]}>
          <boxGeometry args={[0.22, 4.6, 0.1]} />
        </mesh>
      ))}
      <mesh material={mats.gold} position={[0, 4.68, 0.52]}>
        <boxGeometry args={[4.52, 0.22, 0.1]} />
      </mesh>
      <GateDoors doorL={doorL} doorR={doorR} geometry={leaf} mats={mats} half={2} z={0.3} />
      <Nilavilakku position={[-2.9, 0, 2.2]} mats={mats} flames={flames} scale={1.2} />
      <Nilavilakku position={[2.9, 0, 2.2]} mats={mats} flames={flames} scale={1.2} />
      {budget.lights >= 2 && (
        <>
          <pointLight ref={addLight} position={[-2.9, 2.4, 2.6]} color="#FFA94D" distance={12} decay={2} />
          <pointLight ref={addLight} position={[2.9, 2.4, 2.6]} color="#FFA94D" distance={12} decay={2} />
        </>
      )}
      <BananaTrees trees={bananas} trunk={mm.bananaTrunk} leaf={mm.bananaLeaf} />

      {/* The hall: draped walls, a canopy ceiling, pillars */}
      {[-1, 1].map((side) => (
        <mesh key={side} material={mm.drape} position={[side * 7.2, 3, -22]} rotation={[0, (-side * Math.PI) / 2, 0]}>
          <planeGeometry args={[46, 6]} />
        </mesh>
      ))}
      <mesh material={mm.canopy} rotation={[Math.PI / 2, 0, 0]} position={[0, 6, -22]}>
        <planeGeometry args={[14.4, 46]} />
      </mesh>
      <instancedMesh ref={pillarRef} args={[undefined, undefined, pillarItems.length]} material={mm.pillar}>
        <cylinderGeometry args={[0.3, 0.34, 4.6, 16]} />
      </instancedMesh>
      <instancedMesh ref={capRef} args={[undefined, undefined, capItems.length]} material={mats.gold}>
        <cylinderGeometry args={[0.5, 0.34, 0.3, 16]} />
      </instancedMesh>
      <instancedMesh ref={flowerRef} args={[undefined, undefined, flowers.items.length]} material={mm.flower} frustumCulled={false}>
        <sphereGeometry args={[0.058, 6, 4]} />
      </instancedMesh>
      <instancedMesh ref={leafRef} args={[undefined, undefined, thoranams.leaves.length]} material={mm.leaf} geometry={mango} frustumCulled={false} />
      <instancedMesh ref={budRef} args={[undefined, undefined, thoranams.flowers.length]} material={mm.flower} frustumCulled={false}>
        <sphereGeometry args={[0.06, 6, 4]} />
      </instancedMesh>

      {/* Hanging brass lamps down the hall */}
      {LAMP_Z.map((z) => (
        <group key={z} position={[0, 4.1, z]}>
          <mesh material={mats.gold} position={[0, 0.95, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 1.9, 4]} />
          </mesh>
          <mesh material={mats.gold}>
            <sphereGeometry args={[0.26, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          </mesh>
          {[0, 1, 2, 3, 4].map((i) => {
            const a = (i / 5) * Math.PI * 2;
            return (
              <mesh key={i} material={mats.flame} position={[Math.cos(a) * 0.18, 0.1, Math.sin(a) * 0.18]} ref={flameRef(flames)}>
                <coneGeometry args={[0.035, 0.14, 6]} />
              </mesh>
            );
          })}
        </group>
      ))}
      {budget.lights >= 4 &&
        [-9, -25].map((z) => <pointLight key={z} ref={addLight} position={[0, 3.6, z]} color="#FFB060" distance={14} decay={2} />)}

      {/* Rows of red chairs */}
      <instancedMesh ref={seatRef} args={[undefined, undefined, seats.length]} material={mm.velvet}>
        <boxGeometry args={[0.6, 0.12, 0.55]} />
      </instancedMesh>
      <instancedMesh ref={backRef} args={[undefined, undefined, backs.length]} material={mm.velvet}>
        <boxGeometry args={[0.6, 0.8, 0.08]} />
      </instancedMesh>
      <instancedMesh ref={legRef} args={[undefined, undefined, legs.length]} material={mm.chairFrame}>
        <boxGeometry args={[0.56, 0.46, 0.5]} />
      </instancedMesh>

      {/* The manavarai stage */}
      <mesh material={mm.stage} position={[0, STAGE_TOP / 2, STAGE_Z]}>
        <boxGeometry args={[13, STAGE_TOP, 9]} />
      </mesh>
      {[0, 1].map((i) => (
        <mesh key={i} material={mm.stage} position={[0, 0.1 + i * 0.2, STAGE_Z + 4.9 + (1 - i) * 0.45]}>
          <boxGeometry args={[4, 0.2, 0.45]} />
        </mesh>
      ))}
      <mesh material={mm.backdrop} position={[0, STAGE_TOP + 3.5, STAGE_Z - 4.7]}>
        <planeGeometry args={[13, 7]} />
      </mesh>
      {[-6.3, 6.3].map((x) => (
        <mesh key={x} material={mm.pillar} position={[x, 2.9, STAGE_Z + 4.4]}>
          <cylinderGeometry args={[0.22, 0.26, 5.8, 14]} />
        </mesh>
      ))}

      {/* The oonjal: a teak swing on brass chains */}
      <group ref={swing} position={[0, STAGE_TOP + 4.2, STAGE_Z - 2.2]}>
        {[-1, 1].map((sx) => (
          <mesh key={sx} material={mats.gold} position={[sx * 1.05, -1.4, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 2.8, 5]} />
          </mesh>
        ))}
        <mesh material={mm.teak} position={[0, -2.8, 0]}>
          <boxGeometry args={[2.4, 0.12, 0.9]} />
        </mesh>
        <mesh material={mats.gold} position={[0, -2.73, 0.46]}>
          <boxGeometry args={[2.4, 0.05, 0.03]} />
        </mesh>
        <mesh material={mm.velvet} position={[0, -2.68, 0]}>
          <boxGeometry args={[2.2, 0.08, 0.8]} />
        </mesh>
      </group>
      <mesh material={mats.gold} position={[0, STAGE_TOP + 4.25, STAGE_Z - 2.2]}>
        <boxGeometry args={[2.8, 0.1, 0.1]} />
      </mesh>

      {/* Tall kuthuvilakku on the stage, and the homam */}
      <Nilavilakku position={[-2.6, STAGE_TOP, STAGE_Z + 2]} mats={mats} flames={flames} scale={1.45} />
      <Nilavilakku position={[2.6, STAGE_TOP, STAGE_Z + 2]} mats={mats} flames={flames} scale={1.45} />
      <BrassLamp position={[-4.4, STAGE_TOP, STAGE_Z + 3]} mats={mats} flames={flames} />
      <BrassLamp position={[4.4, STAGE_TOP, STAGE_Z + 3]} mats={mats} flames={flames} />
      <group position={[0, STAGE_TOP, STAGE_Z + 2.8]}>
        <mesh material={mm.brick} position={[0, 0.12, 0]}>
          <boxGeometry args={[0.62, 0.24, 0.62]} />
        </mesh>
        <mesh material={mm.teak} position={[0, 0.25, 0]}>
          <boxGeometry args={[0.46, 0.04, 0.46]} />
        </mesh>
        <group ref={fire} position={[0, 0.27, 0]}>
          {stageFlames.map((f, i) => (
            <mesh key={i} material={i % 2 ? mm.fire : mats.flame} position={[f.x * 0.4, (f.h * 0.6) / 2, f.z * 0.4]}>
              <coneGeometry args={[0.05, f.h * 0.6, 6]} />
            </mesh>
          ))}
        </group>
      </group>
      {budget.lights >= 2 && <pointLight ref={addLight} position={[0, STAGE_TOP + 1.2, STAGE_Z + 2.6]} color="#FF9A3A" distance={11} decay={2} />}
      {budget.lights >= 4 && <pointLight ref={addLight} position={[0, STAGE_TOP + 4, STAGE_Z - 1]} color="#FFC877" distance={12} decay={2} />}
    </>
  );
}

const halos: number[] = [];
[-2.9, 2.9].forEach((x) => halos.push(...nilavilakkuFlames([x, 0, 2.2], 1.2).slice(0, 3)));
LAMP_Z.forEach((z) => halos.push(0, 4.2, z));
[-2.6, 2.6].forEach((x) => halos.push(...nilavilakkuFlames([x, STAGE_TOP, STAGE_Z + 2], 1.45).slice(0, 3)));
halos.push(0, STAGE_TOP + 0.45, STAGE_Z + 2.8);

const smallHalos: number[] = [];
[-2.9, 2.9].forEach((x) => smallHalos.push(...nilavilakkuFlames([x, 0, 2.2], 1.2)));
[-2.6, 2.6].forEach((x) => smallHalos.push(...nilavilakkuFlames([x, STAGE_TOP, STAGE_Z + 2], 1.45)));
[-4.4, 4.4].forEach((x) => smallHalos.push(x, STAGE_TOP + 1.65, STAGE_Z + 3));

export const mandapamWorld: WorldDef = {
  Architecture: MandapamArchitecture,
  halos,
  smallHalos,
  light: {
    ambient: "#E8C8A8",
    ambientIntensity: 0.62,
    sky: "#6A3A40",
    ground: "#7A4A20",
    moon: "#FFE2C0",
    warm: "#FFB060",
    fog: [16, 64],
  },
  petals: ["#F28C1B", "#F7C531", "#FFF8EC", "#C0392B"],
};
