"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { makeSeasideTextures } from "../outdoorTextures";
import { seeded } from "../textures";
import { archRib, flameRef, useDisposeMaterials, useInstances, type Item, type V3, type WorldDef, type WorldProps } from "./kit";
import { Palms, Seabirds, SkyDome, type Planted } from "./props";

/**
 * Seaside Sunset 3D: a beach at sunset. Sheer white curtains part under a
 * flowered arbor; a petal-strewn aisle runs between lanterns, white chairs
 * and tiki torches, past palms, down to a driftwood arch hung with
 * fabric at the water's edge. The sea rolls in, foam slides up the sand,
 * the sun sits on the horizon and seabirds circle.
 */

const SHORE_Z = -48;
const ARCH_Z = -44;
const LANTERN_Z = Array.from({ length: 12 }, (_, i) => -3 - i * 3.2);
const TORCH_Z = [-4, -14, -24, -34];
const CHAIR_Z = Array.from({ length: 9 }, (_, i) => -8 - i * 2.4);
const CHAIR_X = [1.7, 2.4, 3.1, 3.8];
const BLOOMS = ["#FFFFFF", "#F8CDB8", "#E8957A", "#FCE8DC", "#F4B6A0"];

function useSeasideMaterials(size: number) {
  const mats = useMemo(() => {
    const tx = makeSeasideTextures(size);
    tx.sea.repeat.set(10, 4);
    return {
      sky: tx.sky,
      sea: new THREE.MeshStandardMaterial({ map: tx.sea, roughness: 0.1, metalness: 0.45, emissive: "#3A2A3A", emissiveIntensity: 0.55 }),
      sand: new THREE.MeshStandardMaterial({ map: tx.sand, roughness: 0.95 }),
      wet: new THREE.MeshStandardMaterial({ color: "#9A7A5A", roughness: 0.3, metalness: 0.2, transparent: true, opacity: 0.55 }),
      foam: new THREE.MeshBasicMaterial({ color: "#FFF4EA", transparent: true, opacity: 0.6, depthWrite: false }),
      white: new THREE.MeshStandardMaterial({ color: "#F6F0E8", roughness: 0.5 }),
      curtain: new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.8, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }),
      fabric: new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.8, transparent: true, opacity: 0.72, side: THREE.DoubleSide, emissive: "#3A2A2A", emissiveIntensity: 0.25 }),
      drift: new THREE.MeshStandardMaterial({ color: "#9A8A74", roughness: 0.9 }),
      bamboo: new THREE.MeshStandardMaterial({ color: "#8A6A3A", roughness: 0.8 }),
      glass: new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.05, transparent: true, opacity: 0.25 }),
      bloom: new THREE.MeshStandardMaterial({ roughness: 0.7 }),
      petal: new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }),
      bark: new THREE.MeshStandardMaterial({ color: "#7A6650", roughness: 0.9 }),
      frond: new THREE.MeshStandardMaterial({ color: "#3A6A3E", roughness: 0.8, side: THREE.DoubleSide, flatShading: true }),
      bird: new THREE.MeshBasicMaterial({ color: "#2A2238", side: THREE.DoubleSide }),
    };
  }, [size]);
  useDisposeMaterials(mats as unknown as Record<string, THREE.Material>);
  return mats;
}

function SeasideArchitecture({ mats, budget, still, flames, doorL, doorR, addLight }: WorldProps) {
  const sm = useSeasideMaterials(budget.tex);
  const arch = useMemo(() => archRib(1.9, 1.9, 0.2, 0.22, false), []);
  const swag = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.8, 3.95, 0),
      new THREE.Vector3(-0.9, 3.45, 0),
      new THREE.Vector3(0, 3.3, 0),
      new THREE.Vector3(0.9, 3.45, 0),
      new THREE.Vector3(1.8, 3.95, 0),
    ]);
    return new THREE.TubeGeometry(curve, 40, 0.07, 6, false);
  }, []);
  const dense = budget.lights > 0;

  const palms = useMemo<Planted[]>(() => {
    const rand = seeded(601);
    return [-1, 1].flatMap((side) =>
      [-6, -18, -30, -40].map((z) => ({ p: [side * (7.5 + rand() * 4), 0, z + rand() * 3] as V3, scale: 0.9 + rand() * 0.4, turn: side > 0 ? -0.3 + rand() * 0.6 : Math.PI - 0.3 + rand() * 0.6 }))
    );
  }, []);

  /* Petals scattered down the aisle */
  const petals = useMemo<Item[]>(() => {
    const rand = seeded(603);
    return Array.from({ length: dense ? 320 : 160 }, () => ({
      p: [(rand() - 0.5) * 1.9, 0.015, 2 - rand() * 44] as V3,
      r: [-Math.PI / 2, 0, rand() * 6] as V3,
    }));
  }, [dense]);
  const petalColors = useMemo(() => ["#FFFFFF", "#F4B6A0", "#E8957A", "#FCE8DC"], []);

  /* White chairs either side */
  const seats = useMemo<Item[]>(() => CHAIR_Z.flatMap((z) => CHAIR_X.flatMap((x) => [-x, x].map((cx) => ({ p: [cx, 0.45, z] as V3 })))), []);
  const backs = useMemo<Item[]>(() => seats.map((s) => ({ p: [s.p[0], 0.85, s.p[2] + 0.22] })), [seats]);
  const legs = useMemo<Item[]>(() => seats.map((s) => ({ p: [s.p[0], 0.22, s.p[2]] })), [seats]);

  /* Glass lanterns along the aisle, tiki torches further out */
  const lanterns = useMemo<Item[]>(() => LANTERN_Z.flatMap((z) => [-1.3, 1.3].map((x) => ({ p: [x, 0.22, z] as V3 }))), []);
  const candles = useMemo<Item[]>(() => lanterns.map((l) => ({ p: [l.p[0], 0.2, l.p[2]] })), [lanterns]);

  /* Flowers on the arbor and the arch */
  const blooms = useMemo<Item[]>(() => {
    const rand = seeded(607);
    const out: Item[] = [];
    const cluster = (c: V3, n: number, r: number) => {
      for (let i = 0; i < n; i++) out.push({ p: [c[0] + (rand() - 0.5) * r, c[1] + (rand() - 0.5) * r * 0.7, c[2] + (rand() - 0.5) * r * 0.5], s: Array(3).fill(0.7 + rand() * 0.6) as V3 });
    };
    cluster([-2.1, 3.7, 0.1], 22, 0.9);
    cluster([2.1, 3.7, 0.1], 22, 0.9);
    cluster([0, 3.75, 0.1], 10, 0.8);
    // Round the driftwood arch
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI - (i / 12) * Math.PI;
      if (i > 3 && i < 9) continue;
      cluster([Math.cos(a) * 2, 2.2 + Math.sin(a) * 2, ARCH_Z], 4, 0.4);
    }
    return out;
  }, []);

  const petalRef = useRef<THREE.InstancedMesh>(null);
  const seatRef = useRef<THREE.InstancedMesh>(null);
  const backRef = useRef<THREE.InstancedMesh>(null);
  const legRef = useRef<THREE.InstancedMesh>(null);
  const lanternRef = useRef<THREE.InstancedMesh>(null);
  const candleRef = useRef<THREE.InstancedMesh>(null);
  const bloomRef = useRef<THREE.InstancedMesh>(null);
  useInstances(petalRef, petals, petalColors);
  useInstances(seatRef, seats);
  useInstances(backRef, backs);
  useInstances(legRef, legs);
  useInstances(lanternRef, lanterns);
  useInstances(candleRef, candles);
  useInstances(bloomRef, blooms, BLOOMS);

  /* The sea rolls, foam slides up and back, the arch's fabric sways. */
  const foam = useRef<THREE.Mesh>(null);
  const drapes = useRef<THREE.Group>(null);
  useFrame((frame) => {
    if (still) return;
    const t = frame.clock.elapsedTime;
    sm.sea.map?.offset.set((t * 0.004) % 1, (t * 0.03) % 1);
    if (foam.current) {
      const k = (Math.sin(t * 0.6) + 1) / 2;
      foam.current.position.z = SHORE_Z + 1.4 - k * 1.6;
      (foam.current.material as THREE.MeshBasicMaterial).opacity = 0.25 + k * 0.45;
    }
    drapes.current?.children.forEach((d, i) => {
      d.rotation.x = Math.sin(t * 1.3 + i) * 0.08;
      d.rotation.z = Math.sin(t * 0.9 + i * 2) * 0.04;
    });
  });

  return (
    <>
      <SkyDome map={sm.sky} />
      {/* Sand, the wet edge, the foam line and the sea */}
      <mesh material={sm.sand} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -18]}>
        <planeGeometry args={[120, 64]} />
      </mesh>
      <mesh material={sm.wet} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, SHORE_Z + 1]}>
        <planeGeometry args={[120, 4]} />
      </mesh>
      <mesh ref={foam} material={sm.foam} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, SHORE_Z + 1]}>
        <planeGeometry args={[120, 0.6]} />
      </mesh>
      <mesh material={sm.sea} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, SHORE_Z - 80]}>
        <planeGeometry args={[260, 160]} />
      </mesh>

      {/* The arbor: white posts and beam, flowers, sheer curtains */}
      {[-2.1, 2.1].map((x) => (
        <mesh key={x} material={sm.white} position={[x, 1.8, 0]}>
          <boxGeometry args={[0.16, 3.6, 0.16]} />
        </mesh>
      ))}
      <mesh material={sm.white} position={[0, 3.65, 0]}>
        <boxGeometry args={[5.2, 0.16, 0.2]} />
      </mesh>
      <group ref={doorL} position={[-2, 0, 0.05]}>
        <mesh material={sm.curtain} position={[1, 1.75, 0]}>
          <planeGeometry args={[2, 3.5, 1, 1]} />
        </mesh>
      </group>
      <group ref={doorR} position={[2, 0, 0.05]} scale={[-1, 1, 1]}>
        <mesh material={sm.curtain} position={[1, 1.75, 0]}>
          <planeGeometry args={[2, 3.5, 1, 1]} />
        </mesh>
      </group>
      {[-2.5, 2.5].map((x) => (
        <mesh key={x} material={sm.curtain} position={[x, 1.8, 0.1]} rotation={[0, 0, x > 0 ? -0.05 : 0.05]}>
          <planeGeometry args={[0.7, 3.6]} />
        </mesh>
      ))}

      {/* Palms, petals, chairs */}
      <Palms trees={palms} trunk={sm.bark} frond={sm.frond} still={still} />
      <instancedMesh ref={petalRef} args={[undefined, undefined, petals.length]} material={sm.petal}>
        <circleGeometry args={[0.05, 6]} />
      </instancedMesh>
      <instancedMesh ref={seatRef} args={[undefined, undefined, seats.length]} material={sm.white}>
        <boxGeometry args={[0.55, 0.08, 0.5]} />
      </instancedMesh>
      <instancedMesh ref={backRef} args={[undefined, undefined, backs.length]} material={sm.white}>
        <boxGeometry args={[0.55, 0.7, 0.06]} />
      </instancedMesh>
      <instancedMesh ref={legRef} args={[undefined, undefined, legs.length]} material={sm.white}>
        <boxGeometry args={[0.5, 0.44, 0.44]} />
      </instancedMesh>

      {/* Lanterns and torches */}
      <instancedMesh ref={lanternRef} args={[undefined, undefined, lanterns.length]} material={sm.glass}>
        <boxGeometry args={[0.26, 0.44, 0.26]} />
      </instancedMesh>
      <instancedMesh ref={candleRef} args={[undefined, undefined, candles.length]} material={mats.flame}>
        <coneGeometry args={[0.035, 0.12, 6]} />
      </instancedMesh>
      {TORCH_Z.flatMap((z) =>
        [-5, 5].map((x) => (
          <group key={`${x}${z}`} position={[x, 0, z]}>
            <mesh material={sm.bamboo} position={[0, 1, 0]}>
              <cylinderGeometry args={[0.04, 0.05, 2, 6]} />
            </mesh>
            <mesh material={sm.bamboo} position={[0, 2.05, 0]}>
              <cylinderGeometry args={[0.09, 0.06, 0.2, 8]} />
            </mesh>
            <mesh material={mats.flame} position={[0, 2.3, 0]} ref={flameRef(flames)}>
              <coneGeometry args={[0.08, 0.3, 8]} />
            </mesh>
          </group>
        ))
      )}
      {budget.lights >= 2 &&
        [TORCH_Z[0], TORCH_Z[2]].map((z, i) => <pointLight key={z} ref={addLight} position={[i ? 5 : -5, 2.4, z]} color="#FFB060" distance={11} decay={2} />)}

      {/* The driftwood arch at the water's edge, fabric swaying */}
      {[-2, 2].map((x) => (
        <mesh key={x} material={sm.drift} position={[x, 1.1, ARCH_Z]} rotation={[0, 0, x > 0 ? -0.04 : 0.04]}>
          <cylinderGeometry args={[0.1, 0.13, 2.2, 7]} />
        </mesh>
      ))}
      <mesh geometry={arch} material={sm.drift} position={[0, 2.2, ARCH_Z - 0.11]} />
      {/* A fabric swag across the top and a drape down each side */}
      <mesh geometry={swag} material={sm.fabric} position={[0, 0, ARCH_Z + 0.2]} />
      <group ref={drapes} position={[0, 0, ARCH_Z + 0.22]}>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 1.75, 3.9, 0]}>
            <mesh material={sm.fabric} position={[s * 0.18, -1.45, 0]} rotation={[0, 0, s * 0.08]}>
              <planeGeometry args={[0.5, 2.9]} />
            </mesh>
          </group>
        ))}
      </group>
      <instancedMesh ref={bloomRef} args={[undefined, undefined, blooms.length]} material={sm.bloom}>
        <icosahedronGeometry args={[0.09, 0]} />
      </instancedMesh>
      {budget.lights >= 4 && <pointLight ref={addLight} position={[0, 3, ARCH_Z + 2]} color="#FFC8A0" distance={12} decay={2} />}

      <Seabirds count={7} material={sm.bird} still={still} center={[0, 0, -55]} />
    </>
  );
}

const halos: number[] = [];
TORCH_Z.forEach((z) => [-5, 5].forEach((x) => halos.push(x, 2.35, z)));

const smallHalos: number[] = [];
LANTERN_Z.forEach((z) => [-1.3, 1.3].forEach((x) => smallHalos.push(x, 0.26, z)));

export const seasideWorld: WorldDef = {
  Architecture: SeasideArchitecture,
  halos,
  smallHalos,
  light: {
    ambient: "#E8B8B8",
    ambientIntensity: 0.48,
    sky: "#B07090",
    ground: "#C8A080",
    moon: "#FFD0A8",
    warm: "#FFA070",
    fog: [26, 120],
  },
  petals: ["#FFFFFF", "#F8CDB8", "#E8957A"],
};
