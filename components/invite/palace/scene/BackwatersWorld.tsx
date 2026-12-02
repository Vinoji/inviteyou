"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { makeBackwatersTextures } from "../outdoorTextures";
import { seeded } from "../textures";
import { GateDoors, doorLeaf, garland, useDisposeMaterials, useInstances, type Item, type V3, type WorldDef, type WorldProps } from "./kit";
import { BananaTrees, Nilavilakku, Palms, SkyDome, nilavilakkuFlames, type Planted } from "./props";

/**
 * Kerala Backwaters 3D: dusk on a lagoon. A padippura gatehouse with a
 * tiled roof opens onto a laterite path along a strip of land, coconut
 * palms leaning over the water either side; nilavilakku lamps light the
 * path, diyas float on the lagoon, a houseboat glows at its mooring, a
 * Chinese fishing net stands against the sky — and at the end, the kalyana
 * pandal under its tiled roof, hung with kuruthola.
 */

const LAMP_Z = [-6, -14, -22, -30, -38];
const PANDAL_Z = -50;
const BOAT: V3 = [8.6, 0, -22];
const DIYAS = 44;

function useBackwatersMaterials(size: number) {
  const mats = useMemo(() => {
    const tx = makeBackwatersTextures(size);
    return {
      sky: tx.sky,
      water: new THREE.MeshStandardMaterial({ map: tx.water, roughness: 0.15, metalness: 0.4, emissive: "#1A2630", emissiveIntensity: 0.6 }),
      path: new THREE.MeshStandardMaterial({ map: tx.path, roughness: 0.9 }),
      wall: new THREE.MeshStandardMaterial({ map: tx.wall, roughness: 0.9 }),
      grass: new THREE.MeshStandardMaterial({ map: tx.grass, roughness: 0.95 }),
      tiles: new THREE.MeshStandardMaterial({ map: tx.tiles, roughness: 0.75, side: THREE.DoubleSide }),
      thatch: new THREE.MeshStandardMaterial({ map: tx.thatch, roughness: 0.95, side: THREE.DoubleSide }),
      bark: new THREE.MeshStandardMaterial({ map: tx.bark, roughness: 0.9 }),
      frond: new THREE.MeshStandardMaterial({ color: "#2E6B3A", roughness: 0.8, side: THREE.DoubleSide, flatShading: true }),
      teak: new THREE.MeshStandardMaterial({ color: "#4A2A14", roughness: 0.6 }),
      gable: new THREE.MeshStandardMaterial({ color: "#6A3A1C", roughness: 0.55, side: THREE.DoubleSide }),
      hull: new THREE.MeshStandardMaterial({ color: "#3A2414", roughness: 0.55 }),
      kuruthola: new THREE.MeshStandardMaterial({ color: "#EAD890", roughness: 0.8, side: THREE.DoubleSide, emissive: "#3A3010", emissiveIntensity: 0.3 }),
      bananaLeaf: new THREE.MeshStandardMaterial({ color: "#3E8E3A", roughness: 0.7, side: THREE.DoubleSide, flatShading: true }),
      bananaTrunk: new THREE.MeshStandardMaterial({ color: "#7FA24A", roughness: 0.8 }),
      clay: new THREE.MeshStandardMaterial({ color: "#A0502A", roughness: 0.8 }),
      net: new THREE.MeshBasicMaterial({ color: "#1A1A1E", transparent: true, opacity: 0.55, side: THREE.DoubleSide, wireframe: true }),
      windowGlow: new THREE.MeshBasicMaterial({ color: "#FFC877" }),
      flower: new THREE.MeshStandardMaterial({ roughness: 0.75 }),
      hill: new THREE.MeshStandardMaterial({ color: "#1E2E2A", roughness: 1, flatShading: true }),
    };
  }, [size]);
  useDisposeMaterials(mats as unknown as Record<string, THREE.Material>);
  return mats;
}

/** Palms along both banks of the path, leaning out over the water,
 * and a darker row on the far shores. */
function plantPalms(): Planted[] {
  const rand = seeded(501);
  const out: Planted[] = [];
  for (let z = -2; z > -46; z -= 4.6) {
    for (const side of [-1, 1]) {
      const x = side * (3.4 + rand() * 1.2);
      // Lean outwards (towards the water), a little forward or back
      const turn = side > 0 ? -0.2 + rand() * 0.4 : Math.PI - 0.2 + rand() * 0.4;
      out.push({ p: [x, 0, z + (rand() - 0.5) * 1.6], scale: 0.85 + rand() * 0.35, turn });
    }
  }
  for (let z = 6; z > -70; z -= 6) {
    for (const side of [-1, 1]) {
      out.push({ p: [side * (17 + rand() * 6), 0, z + rand() * 3], scale: 1 + rand() * 0.4, turn: rand() * Math.PI * 2 });
    }
  }
  return out;
}

function BackwatersArchitecture({ mats, budget, still, flames, doorL, doorR, addLight }: WorldProps) {
  const bm = useBackwatersMaterials(budget.tex);
  const leaf = useMemo(() => doorLeaf(1.6, 3.1, "flat"), []);
  const palms = useMemo(() => plantPalms(), []);
  const bananas = useMemo<Planted[]>(
    () => [
      { p: [-4.6, 0.4, PANDAL_Z + 3.6], scale: 1.1, turn: 0.4 },
      { p: [4.6, 0.4, PANDAL_Z + 3.6], scale: 1.1, turn: 1.6 },
    ],
    []
  );

  /* Diyas floating on the lagoon either side of the path */
  const diyas = useMemo<Item[]>(() => {
    const rand = seeded(503);
    return Array.from({ length: DIYAS }, (_, i) => {
      const side = i % 2 ? 1 : -1;
      return { p: [side * (6 + rand() * 7), 0.02, 2 - rand() * 50] as V3 };
    });
  }, []);
  const diyaFlames = useMemo<Item[]>(() => diyas.map((d) => ({ p: [d.p[0], 0.13, d.p[2]] })), [diyas]);

  /* Kuruthola: pale coconut-leaf strips hanging round the pandal's eaves */
  const strips = useMemo<Item[]>(() => {
    const out: Item[] = [];
    for (let x = -4.6; x <= 4.6; x += 0.32) [PANDAL_Z + 3.9, PANDAL_Z - 3.9].forEach((z) => out.push({ p: [x, 3.15, z] }));
    for (let z = PANDAL_Z - 3.6; z <= PANDAL_Z + 3.6; z += 0.32) [-4.9, 4.9].forEach((x) => out.push({ p: [x, 3.15, z], r: [0, Math.PI / 2, 0] }));
    return out;
  }, []);

  /* Garlands across the front of the pandal */
  const flowers = useMemo(() => {
    const pts = garland([-4.6, 3.2, PANDAL_Z + 4], [4.6, 3.2, PANDAL_Z + 4], 40, 0.6);
    return pts.map<Item>((p) => ({ p }));
  }, []);

  const diyaRef = useRef<THREE.InstancedMesh>(null);
  const diyaFlameRef = useRef<THREE.InstancedMesh>(null);
  const stripRef = useRef<THREE.InstancedMesh>(null);
  const flowerRef = useRef<THREE.InstancedMesh>(null);
  useInstances(diyaRef, diyas);
  useInstances(diyaFlameRef, diyaFlames);
  useInstances(stripRef, strips);
  useInstances(flowerRef, flowers, ["#F7C531", "#FFFFFF", "#F28C1B"]);

  /* The lagoon ripples; the diyas bob; the houseboat rocks. */
  const boat = useRef<THREE.Group>(null);
  useFrame((frame) => {
    if (still) return;
    const t = frame.clock.elapsedTime;
    bm.water.map?.offset.set((t * 0.008) % 1, (t * 0.02) % 1);
    if (boat.current) {
      boat.current.rotation.z = Math.sin(t * 0.7) * 0.02;
      boat.current.position.y = Math.sin(t * 0.9) * 0.04;
    }
  });

  /* Pandal roof: two tiled slopes from a ridge along x, gable ends */
  const roof = (y: number, w: number, d: number, rise: number) => {
    const tilt = Math.atan2(rise, d / 2);
    return (
      <group position={[0, y, PANDAL_Z]}>
        {[-1, 1].map((s) => (
          <group key={`f${s}`} position={[0, rise / 2, (s * d) / 4]} rotation={[s * tilt, 0, 0]}>
            <mesh material={bm.tiles} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[w, Math.hypot(d / 2, rise) * 1.08]} />
            </mesh>
          </group>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={`s${s}`} material={bm.teak} position={[(s * w) / 2, 0, 0]} rotation={[0, (s * Math.PI) / 2, 0]}>
            <shapeGeometry args={[triangle(d, rise)]} />
          </mesh>
        ))}
      </group>
    );
  };

  return (
    <>
      <SkyDome map={bm.sky} />
      {/* Distant shore hills, the lagoon, the strip of land and the path */}
      {[-1, 1].map((side) =>
        [0, 1, 2].map((i) => (
          <mesh key={`${side}${i}`} material={bm.hill} position={[side * (34 + i * 8), -2, -10 - i * 26]} scale={[1.8, 1, 1.4]}>
            <sphereGeometry args={[9, 10, 6]} />
          </mesh>
        ))
      )}
      <mesh material={bm.water} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, -25]}>
        <planeGeometry args={[220, 220]} />
      </mesh>
      <mesh material={bm.grass} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -22]}>
        <planeGeometry args={[11, 68]} />
      </mesh>
      <mesh material={bm.path} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -22]}>
        <planeGeometry args={[2.4, 64]} />
      </mesh>

      {/* The padippura: laterite walls and a tiled gatehouse */}
      {[-1, 1].map((s) => (
        <mesh key={s} material={bm.wall} position={[s * 4.4, 1.1, 0]}>
          <boxGeometry args={[4.6, 2.2, 0.6]} />
        </mesh>
      ))}
      {[-2.25, 2.25].flatMap((x) =>
        [-1, 1].map((z) => (
          <mesh key={`${x}${z}`} material={bm.teak} position={[x, 1.7, z]}>
            <boxGeometry args={[0.28, 3.4, 0.28]} />
          </mesh>
        ))
      )}
      <mesh material={bm.wall} position={[0, 0.2, 0]}>
        <boxGeometry args={[5, 0.4, 2.6]} />
      </mesh>
      <group position={[0, 3.4, 0]}>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.95, 0.9, 0]} rotation={[0, 0, -s * Math.atan2(1.8, 1.9)]}>
            <mesh material={bm.tiles} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[Math.hypot(1.9, 1.8) * 1.15, 3.4]} />
            </mesh>
          </group>
        ))}
        {/* The carved gable, set under the roof's overhang */}
        <mesh material={bm.gable} position={[0, 0.25, 1.35]}>
          <shapeGeometry args={[triangle(2.7, 1.3)]} />
        </mesh>
        <mesh material={mats.gold} position={[0, 0.25, 1.37]}>
          <shapeGeometry args={[triangle(1.2, 0.58)]} />
        </mesh>
        <mesh material={mats.gold} position={[0, 2, 0]}>
          <cylinderGeometry args={[0.06, 0.1, 0.5, 8]} />
        </mesh>
      </group>
      <GateDoors doorL={doorL} doorR={doorR} geometry={leaf} mats={mats} half={1.6} z={0.4} />

      {/* Palms, and banana trees at the pandal */}
      <Palms trees={palms} trunk={bm.bark} frond={bm.frond} still={still} />
      <BananaTrees trees={bananas} trunk={bm.bananaTrunk} leaf={bm.bananaLeaf} />

      {/* Nilavilakku along the path */}
      {LAMP_Z.map((z, i) => (
        <Nilavilakku key={z} position={[i % 2 ? 1.8 : -1.8, 0, z]} mats={mats} flames={flames} scale={0.95} />
      ))}
      {budget.lights >= 2 &&
        [LAMP_Z[0], LAMP_Z[3]].map((z, i) => (
          <pointLight key={z} ref={addLight} position={[i ? 1.8 : -1.8, 2, z]} color="#FFB060" distance={10} decay={2} />
        ))}

      {/* Floating diyas */}
      <instancedMesh ref={diyaRef} args={[undefined, undefined, diyas.length]} material={bm.clay}>
        <sphereGeometry args={[0.09, 8, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
      </instancedMesh>
      <instancedMesh ref={diyaFlameRef} args={[undefined, undefined, diyaFlames.length]} material={mats.flame}>
        <coneGeometry args={[0.03, 0.12, 6]} />
      </instancedMesh>

      {/* The houseboat (kettuvallam) at its mooring */}
      <group ref={boat} position={BOAT}>
        {/* Hull: a long capsule lying along z, flattened */}
        <mesh material={bm.hull} position={[0, 0.15, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.42]}>
          <capsuleGeometry args={[1.2, 9, 6, 14]} />
        </mesh>
        <mesh material={bm.thatch} position={[0, 0.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.35, 1.35, 7.5, 18, 1, true, -Math.PI / 2, Math.PI]} />
        </mesh>
        {[-2.4, 0, 2.4].map((z) =>
          [-1, 1].map((s) => (
            <mesh key={`${z}${s}`} material={bm.windowGlow} position={[s * 1.18, 0.95, z]} rotation={[0, (s * Math.PI) / 2, 0]}>
              <planeGeometry args={[1.1, 0.5]} />
            </mesh>
          ))
        )}
        {[-3.6, 3.6].map((z) => (
          <mesh key={z} material={mats.lantern} position={[0, 2.2, z]}>
            <sphereGeometry args={[0.16, 10, 8]} />
          </mesh>
        ))}
      </group>
      {budget.lights >= 4 && <pointLight ref={addLight} position={[BOAT[0] - 1.6, 1.6, BOAT[2]]} color="#FFB868" distance={12} decay={2} />}

      {/* A Chinese fishing net against the sky */}
      <group position={[-11, 0, -34]} rotation={[0, 0.6, 0]}>
        <mesh material={bm.teak} position={[0, 2.6, 0]} rotation={[0, 0, 0.9]}>
          <cylinderGeometry args={[0.08, 0.1, 9, 6]} />
        </mesh>
        <mesh material={bm.teak} position={[0, 2.6, 0]} rotation={[0.5, 0, 0.9]}>
          <cylinderGeometry args={[0.08, 0.1, 9, 6]} />
        </mesh>
        <mesh material={bm.net} position={[-3.6, 4.2, 0]} rotation={[0.2, 0, 0.3]}>
          <planeGeometry args={[4, 4, 8, 8]} />
        </mesh>
      </group>

      {/* The kalyana pandal */}
      <mesh material={bm.wall} position={[0, 0.2, PANDAL_Z]}>
        <boxGeometry args={[10, 0.4, 8.4]} />
      </mesh>
      {[-4.6, -1.6, 1.6, 4.6].flatMap((x) =>
        [PANDAL_Z - 3.8, PANDAL_Z + 3.8].map((z) => (
          <mesh key={`${x}${z}`} material={bm.teak} position={[x, 1.85, z]}>
            <cylinderGeometry args={[0.13, 0.15, 2.9, 10]} />
          </mesh>
        ))
      )}
      {roof(3.3, 10.6, 9, 2.2)}
      <instancedMesh ref={stripRef} args={[undefined, undefined, strips.length]} material={bm.kuruthola}>
        <planeGeometry args={[0.1, 0.55]} />
      </instancedMesh>
      <instancedMesh ref={flowerRef} args={[undefined, undefined, flowers.length]} material={bm.flower}>
        <sphereGeometry args={[0.06, 6, 4]} />
      </instancedMesh>
      <Nilavilakku position={[-1.6, 0.4, PANDAL_Z + 1.4]} mats={mats} flames={flames} scale={1.3} />
      <Nilavilakku position={[1.6, 0.4, PANDAL_Z + 1.4]} mats={mats} flames={flames} scale={1.3} />
      {/* Para of paddy, and a seat for the couple */}
      <mesh material={mats.gold} position={[0, 0.62, PANDAL_Z + 1.6]}>
        <cylinderGeometry args={[0.24, 0.2, 0.44, 14]} />
      </mesh>
      <mesh material={bm.kuruthola} position={[0, 0.9, PANDAL_Z + 1.6]}>
        <coneGeometry args={[0.24, 0.16, 14]} />
      </mesh>
      <mesh material={bm.teak} position={[0, 0.75, PANDAL_Z - 2]}>
        <boxGeometry args={[2.4, 0.7, 0.9]} />
      </mesh>
      {budget.lights >= 2 && <pointLight ref={addLight} position={[0, 2.4, PANDAL_Z + 1]} color="#FFB868" distance={12} decay={2} />}
    </>
  );
}

/** An isosceles triangle `w` wide and `h` tall, base on y = 0. */
function triangle(w: number, h: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(0, h);
  s.closePath();
  return s;
}

const halos: number[] = [];
LAMP_Z.forEach((z, i) => halos.push(...nilavilakkuFlames([i % 2 ? 1.8 : -1.8, 0, z], 0.95).slice(0, 3)));
[-1.6, 1.6].forEach((x) => halos.push(...nilavilakkuFlames([x, 0.4, PANDAL_Z + 1.4], 1.3).slice(0, 3)));
[-3.6, 3.6].forEach((z) => halos.push(BOAT[0], 2.2, BOAT[2] + z));

const smallHalos: number[] = [];
LAMP_Z.forEach((z, i) => smallHalos.push(...nilavilakkuFlames([i % 2 ? 1.8 : -1.8, 0, z], 0.95)));
{
  const rand = seeded(503);
  for (let i = 0; i < DIYAS; i++) {
    const side = i % 2 ? 1 : -1;
    smallHalos.push(side * (6 + rand() * 7), 0.16, 2 - rand() * 50);
  }
}

export const backwatersWorld: WorldDef = {
  Architecture: BackwatersArchitecture,
  halos,
  smallHalos,
  light: {
    ambient: "#D8B8B0",
    ambientIntensity: 0.6,
    sky: "#6A4A7A",
    ground: "#2A3A2A",
    moon: "#FFC8A0",
    warm: "#FFB070",
    fog: [18, 80],
  },
  petals: ["#FFFFFF", "#F7C531", "#F28C1B"],
};
