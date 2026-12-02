"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { makeMughalTextures } from "../outdoorTextures";
import {
  GateDoors,
  archRib,
  doorLeaf,
  gatewayWall,
  useDisposeMaterials,
  useInstances,
  type CommonMats,
  type Item,
  type V3,
  type WorldDef,
  type WorldProps,
} from "./kit";
import { Cypresses, SkyDome, onionDomeGeometry } from "./props";

/**
 * Mughal Garden 3D: a charbagh by moonlight. A red-sandstone gateway with a
 * pointed arch, marble inlay, chhatris and minarets opens onto a long
 * reflecting pool with fountains and floating candles, stone walks between
 * flower beds and avenues of cypress, lantern-lit arcades either side — and
 * at the end a white marble pavilion under an onion dome, beneath a
 * crescent moon.
 */

const POOL_HALF = 1.25;
const POOL_FROM = -3;
const POOL_TO = -44;
const JET_Z = Array.from({ length: 10 }, (_, i) => -5 - i * 4);
const CYPRESS_Z = Array.from({ length: 11 }, (_, i) => -4 - i * 4);
const ARCADE_X = 10;
const ARCH_Z = Array.from({ length: 10 }, (_, i) => -6 - i * 4);
const PAVILION_Z = -54;

function useMughalMaterials(size: number) {
  const mats = useMemo(() => {
    const tx = makeMughalTextures(size);
    // The facade's UVs are in metres: one inlaid panel every 4 m.
    const front = tx.sandstone.clone();
    front.repeat.set(1 / 4, 1 / 4);
    const arcade = tx.sandstone.clone();
    arcade.repeat.set(20, 3);
    return {
      sky: tx.sky,
      sandstone: new THREE.MeshStandardMaterial({ map: front, roughness: 0.75 }),
      arcade: new THREE.MeshStandardMaterial({ map: arcade, roughness: 0.75 }),
      marble: new THREE.MeshStandardMaterial({ map: tx.marble, roughness: 0.25, metalness: 0.05 }),
      dome: new THREE.MeshStandardMaterial({ color: "#F8F4EA", roughness: 0.3, emissive: "#20282E", emissiveIntensity: 0.35 }),
      pool: new THREE.MeshStandardMaterial({ map: tx.pool, roughness: 0.05, metalness: 0.55, emissive: "#0A1E24", emissiveIntensity: 0.5 }),
      walk: new THREE.MeshStandardMaterial({ map: tx.walk, roughness: 0.8 }),
      parterre: new THREE.MeshStandardMaterial({ map: tx.parterre, roughness: 0.9 }),
      grass: new THREE.MeshStandardMaterial({ map: tx.grass, roughness: 0.95 }),
      cypress: new THREE.MeshStandardMaterial({ color: "#163A24", roughness: 0.9, flatShading: true }),
      jet: new THREE.MeshBasicMaterial({ color: "#DDF4FF", transparent: true, opacity: 0.55, depthWrite: false }),
      glow: new THREE.MeshBasicMaterial({ color: "#FFC877" }),
      candle: new THREE.MeshStandardMaterial({ color: "#F4EEE2", roughness: 0.6 }),
    };
  }, [size]);
  useDisposeMaterials(mats as unknown as Record<string, THREE.Material>);
  return mats;
}

/** A chhatri: four slim pillars, a slab and a little onion dome. */
function Chhatri({ position, scale = 1, mm, mats, dome }: { position: V3; scale?: number; mm: ReturnType<typeof useMughalMaterials>; mats: CommonMats; dome: THREE.BufferGeometry }) {
  return (
    <group position={position} scale={scale}>
      {[-0.45, 0.45].flatMap((x) =>
        [-0.45, 0.45].map((z) => (
          <mesh key={`${x}${z}`} material={mm.marble} position={[x, 0.55, z]}>
            <cylinderGeometry args={[0.06, 0.07, 1.1, 8]} />
          </mesh>
        ))
      )}
      <mesh material={mm.marble} position={[0, 1.15, 0]}>
        <boxGeometry args={[1.3, 0.12, 1.3]} />
      </mesh>
      <mesh geometry={dome} material={mm.dome} position={[0, 1.2, 0]} />
      <mesh material={mats.gold} position={[0, 2.25, 0]}>
        <coneGeometry args={[0.04, 0.3, 6]} />
      </mesh>
    </group>
  );
}

/** A minaret: a tall marble shaft with balconies and a little dome. */
function Minaret({ position, height, mm, mats, dome }: { position: V3; height: number; mm: ReturnType<typeof useMughalMaterials>; mats: CommonMats; dome: THREE.BufferGeometry }) {
  return (
    <group position={position}>
      <mesh material={mm.marble} position={[0, height / 2, 0]}>
        <cylinderGeometry args={[0.32, 0.42, height, 12]} />
      </mesh>
      {[0.4, 0.72].map((t) => (
        <mesh key={t} material={mm.marble} position={[0, height * t, 0]}>
          <cylinderGeometry args={[0.6, 0.5, 0.18, 14]} />
        </mesh>
      ))}
      <mesh geometry={dome} material={mm.dome} position={[0, height, 0]} scale={0.7} />
      <mesh material={mats.gold} position={[0, height + 0.85, 0]}>
        <coneGeometry args={[0.04, 0.3, 6]} />
      </mesh>
    </group>
  );
}

function MughalArchitecture({ mats, budget, still, doorL, doorR, addLight }: WorldProps) {
  const mm = useMughalMaterials(budget.tex);
  const front = useMemo(() => gatewayWall(16, 9, 2, 4.2, 1.2, "pointed"), []);
  const leaf = useMemo(() => doorLeaf(2, 4.2, "pointed"), []);
  const frame = useMemo(() => archRib(2.05, 3.5, 0.22, 0.14, true), []);
  const arcadeArch = useMemo(() => archRib(1.4, 2.4, 0.16, 0.12, true), []);
  const smallDome = useMemo(() => onionDomeGeometry(0.62, 1.1), []);
  const bigDome = useMemo(() => onionDomeGeometry(2.6, 4.6), []);
  const pavFront = useMemo(() => gatewayWall(8, 6, 1.5, 3.2, 0.6, "pointed"), []);

  const cypresses = useMemo<Item[]>(
    () => CYPRESS_Z.flatMap((z) => [-3.9, 3.9].map((x) => ({ p: [x, 2.4, z] as V3, s: [0.7, 3.2, 0.7] as V3 }))),
    []
  );
  const jets = useMemo<Item[]>(() => JET_Z.map((z) => ({ p: [0, 0.75, z] as V3 })), []);
  const sprays = useMemo<Item[]>(() => JET_Z.map((z) => ({ p: [0, 1.35, z] as V3, s: [1, 0.45, 1] as V3 })), []);
  const candles = useMemo<Item[]>(
    () => Array.from({ length: 24 }, (_, i) => ({ p: [(i % 2 ? 0.7 : -0.7), 0.2, -4 - i * 1.65] as V3 })),
    []
  );
  const candleFlames = useMemo<Item[]>(() => candles.map((c) => ({ p: [c.p[0], 0.31, c.p[2]] })), [candles]);
  const arches = useMemo<Item[]>(
    () => ARCH_Z.flatMap((z) => [-1, 1].map((s) => ({ p: [s * (ARCADE_X - 0.05), 0.9, z] as V3, r: [0, (s * -Math.PI) / 2, 0] as V3 }))),
    []
  );
  const lanterns = useMemo<Item[]>(() => ARCH_Z.flatMap((z) => [-1, 1].map((s) => ({ p: [s * (ARCADE_X - 0.6), 2.6, z] as V3 }))), []);

  const cypressRef = useRef<THREE.InstancedMesh>(null);
  const jetRef = useRef<THREE.InstancedMesh>(null);
  const sprayRef = useRef<THREE.InstancedMesh>(null);
  const candleRef = useRef<THREE.InstancedMesh>(null);
  const flameRef2 = useRef<THREE.InstancedMesh>(null);
  const archRef = useRef<THREE.InstancedMesh>(null);
  const lanternRef = useRef<THREE.InstancedMesh>(null);
  useInstances(cypressRef, cypresses);
  useInstances(jetRef, jets);
  useInstances(sprayRef, sprays);
  useInstances(candleRef, candles);
  useInstances(flameRef2, candleFlames);
  useInstances(archRef, arches);
  useInstances(lanternRef, lanterns);

  /* The pool shimmers; the fountains rise and fall. */
  useFrame((frame) => {
    if (still) return;
    const t = frame.clock.elapsedTime;
    mm.pool.map?.offset.set((t * 0.01) % 1, (t * 0.015) % 1);
    const mesh = jetRef.current;
    const spray = sprayRef.current;
    if (!mesh || !spray) return;
    const m = new THREE.Matrix4();
    jets.forEach((j, i) => {
      const h = 0.85 + Math.sin(t * 2.2 + i * 0.7) * 0.18;
      m.makeScale(1, h, 1).setPosition(j.p[0], 0.15 + h * 0.6, j.p[2]);
      mesh.setMatrixAt(i, m);
      m.makeScale(1, 0.45, 1).setPosition(j.p[0], 0.15 + h * 1.2, j.p[2]);
      spray.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    spray.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <SkyDome map={mm.sky} />
      {/* Lawn, walks, beds and the reflecting pool with its marble rim */}
      <mesh material={mm.grass} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -25]}>
        <planeGeometry args={[120, 120]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh material={mm.walk} rotation={[-Math.PI / 2, 0, 0]} position={[s * 2.4, 0.01, -22]}>
            <planeGeometry args={[2.2, 46]} />
          </mesh>
          <mesh material={mm.parterre} rotation={[-Math.PI / 2, 0, 0]} position={[s * 6.6, 0.01, -23]}>
            <planeGeometry args={[4.6, 40]} />
          </mesh>
          <mesh material={mm.marble} position={[s * (POOL_HALF + 0.12), 0.12, (POOL_FROM + POOL_TO) / 2]}>
            <boxGeometry args={[0.24, 0.24, POOL_FROM - POOL_TO]} />
          </mesh>
        </group>
      ))}
      <mesh material={mm.pool} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, (POOL_FROM + POOL_TO) / 2]}>
        <planeGeometry args={[POOL_HALF * 2, POOL_FROM - POOL_TO]} />
      </mesh>
      <instancedMesh ref={jetRef} args={[undefined, undefined, jets.length]} material={mm.jet} frustumCulled={false}>
        <cylinderGeometry args={[0.035, 0.02, 1.2, 8, 1, true]} />
      </instancedMesh>
      <instancedMesh ref={sprayRef} args={[undefined, undefined, jets.length]} material={mm.jet} frustumCulled={false}>
        <sphereGeometry args={[0.2, 10, 6]} />
      </instancedMesh>
      <instancedMesh ref={candleRef} args={[undefined, undefined, candles.length]} material={mm.candle}>
        <cylinderGeometry args={[0.05, 0.05, 0.16, 8]} />
      </instancedMesh>
      <instancedMesh ref={flameRef2} args={[undefined, undefined, candleFlames.length]} material={mats.flame}>
        <coneGeometry args={[0.025, 0.08, 6]} />
      </instancedMesh>

      <Cypresses at={cypresses} material={mm.cypress} />

      {/* The gateway */}
      <mesh geometry={front} material={mm.sandstone} position={[0, 0, -0.6]} />
      <mesh geometry={frame} material={mm.marble} position={[0, 4.2, 0.62]} />
      {[-2.16, 2.16].map((x) => (
        <mesh key={x} material={mm.marble} position={[x, 2.1, 0.62]}>
          <boxGeometry args={[0.22, 4.2, 0.14]} />
        </mesh>
      ))}
      <mesh material={mats.gold} position={[0, 8.2, 0.62]}>
        <boxGeometry args={[9, 0.3, 0.1]} />
      </mesh>
      <GateDoors doorL={doorL} doorR={doorR} geometry={leaf} mats={mats} half={2} z={0.1} />
      <Chhatri position={[-6.4, 9, 0]} mm={mm} mats={mats} dome={smallDome} />
      <Chhatri position={[6.4, 9, 0]} mm={mm} mats={mats} dome={smallDome} />
      <Minaret position={[-8.6, 0, 0.4]} height={12} mm={mm} mats={mats} dome={smallDome} />
      <Minaret position={[8.6, 0, 0.4]} height={12} mm={mm} mats={mats} dome={smallDome} />
      {budget.lights >= 2 && (
        <>
          <pointLight ref={addLight} position={[-2.8, 3, 2]} color="#FFC877" distance={11} decay={2} />
          <pointLight ref={addLight} position={[2.8, 3, 2]} color="#FFC877" distance={11} decay={2} />
        </>
      )}

      {/* Arcades either side, a lantern in every arch */}
      {[-1, 1].map((s) => (
        <mesh key={s} material={mm.arcade} position={[s * ARCADE_X, 2.4, -25]} rotation={[0, (-s * Math.PI) / 2, 0]}>
          <planeGeometry args={[44, 4.8]} />
        </mesh>
      ))}
      <instancedMesh ref={archRef} args={[undefined, undefined, arches.length]} material={mm.marble} geometry={arcadeArch} />
      <instancedMesh ref={lanternRef} args={[undefined, undefined, lanterns.length]} material={mats.lantern}>
        <octahedronGeometry args={[0.2, 0]} />
      </instancedMesh>
      {budget.lights >= 4 &&
        [-14, -30].map((z) => <pointLight key={z} ref={addLight} position={[0, 3, z]} color="#FFC877" distance={14} decay={2} />)}

      {/* The marble pavilion */}
      <mesh material={mm.marble} position={[0, 0.4, PAVILION_Z]}>
        <boxGeometry args={[12, 0.8, 11]} />
      </mesh>
      <group position={[0, 0.8, PAVILION_Z + 2.8]}>
        <mesh geometry={pavFront} material={mm.marble} position={[0, 0, 0]} />
        <mesh material={mm.glow} position={[0, 2, -0.15]}>
          <planeGeometry args={[3, 4.6]} />
        </mesh>
      </group>
      <mesh material={mm.marble} position={[0, 3.8, PAVILION_Z - 0.2]}>
        <boxGeometry args={[8, 6, 5.4]} />
      </mesh>
      <mesh material={mm.marble} position={[0, 7.3, PAVILION_Z - 0.2]}>
        <cylinderGeometry args={[2.3, 2.4, 1, 24]} />
      </mesh>
      <mesh geometry={bigDome} material={mm.dome} position={[0, 7.8, PAVILION_Z - 0.2]} />
      <mesh material={mats.gold} position={[0, 12.7, PAVILION_Z - 0.2]}>
        <coneGeometry args={[0.08, 0.9, 8]} />
      </mesh>
      {[-3.4, 3.4].flatMap((x) =>
        [PAVILION_Z + 2, PAVILION_Z - 2.4].map((z) => <Chhatri key={`${x}${z}`} position={[x, 6.8, z]} scale={0.8} mm={mm} mats={mats} dome={smallDome} />)
      )}
      {[-5.6, 5.6].flatMap((x) =>
        [PAVILION_Z + 5, PAVILION_Z - 5].map((z) => <Minaret key={`${x}${z}`} position={[x, 0.8, z]} height={9} mm={mm} mats={mats} dome={smallDome} />)
      )}
      {budget.lights >= 2 && <pointLight ref={addLight} position={[0, 3, PAVILION_Z + 4.5]} color="#FFC877" distance={13} decay={2} />}
    </>
  );
}

const halos: number[] = [];
[-2.8, 2.8].forEach((x) => halos.push(x, 3, 1.2));
ARCH_Z.forEach((z) => [-1, 1].forEach((s) => halos.push(s * (ARCADE_X - 0.6), 2.6, z)));
halos.push(0, 2.8, PAVILION_Z + 2.4);

const smallHalos: number[] = [];
Array.from({ length: 24 }, (_, i) => smallHalos.push(i % 2 ? 0.7 : -0.7, 0.33, -4 - i * 1.65));

export const mughalWorld: WorldDef = {
  Architecture: MughalArchitecture,
  halos,
  smallHalos,
  light: {
    ambient: "#A8B8C8",
    ambientIntensity: 0.55,
    sky: "#2A4A6A",
    ground: "#1A2A1A",
    moon: "#D8E4FF",
    warm: "#FFC070",
    fog: [20, 90],
  },
  petals: ["#FFFFFF", "#C0392B", "#F2DA94"],
};
