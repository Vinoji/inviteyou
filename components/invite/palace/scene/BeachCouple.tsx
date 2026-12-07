"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useDisposeMaterials } from "./kit";

/**
 * Beach Mandap 3D's bride and groom, hand in hand, walking down the aisle a
 * few steps ahead of the guest's camera. Scrolling moves the camera, so the
 * couple walks as the guest scrolls (and steps back when the guest scrolls
 * up). At the mandap they stop and turn round to face the guests. Low-poly:
 * a groom in an ivory sherwani and red safa, a bride in a red lehenga with
 * a gold veil and jasmine in her hair. Built facing +z.
 */

/** How far ahead of the camera they walk. */
const LEAD = 7;

export default function BeachCouple({ start, end, still }: { start: number; end: number; still: boolean }) {
  const m = useMemo(() => {
    const std = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
      new THREE.MeshStandardMaterial({ color, roughness: 0.7, flatShading: true, ...extra });
    return {
      skin: std("#B07A56"),
      hair: std("#1A1210"),
      sherwani: std("#F6EAD2", { roughness: 0.55 }),
      gold: std("#E0A83A", { metalness: 0.6, roughness: 0.35, emissive: "#5A3A10", emissiveIntensity: 0.3 }),
      safa: std("#C8283C"),
      churidar: std("#FBF4E6"),
      shoe: std("#5A3220"),
      lehenga: std("#B81E3A", { emissive: "#3A0610", emissiveIntensity: 0.25 }),
      veil: std("#F2B44A", { transparent: true, opacity: 0.72, side: THREE.DoubleSide, roughness: 0.5 }),
      jasmine: std("#FFFFFF", { emissive: "#FFFFFF", emissiveIntensity: 0.15 }),
      stole: std("#8E1A2E"),
    };
  }, []);
  useDisposeMaterials(m);

  const root = useRef<THREE.Group>(null);
  const turn = useRef<THREE.Group>(null);
  const legs = useRef<(THREE.Group | null)[]>([]);
  const swing = useRef<(THREE.Group | null)[]>([]);
  const skirt = useRef<THREE.Mesh>(null);
  const veil = useRef<THREE.Mesh>(null);
  const state = useRef({ z: Number.NaN, phase: 0, face: Math.PI });

  useFrame((frame, rawDelta) => {
    const g = root.current;
    if (!g) return;
    const delta = Math.min(rawDelta, 0.1);
    const s = state.current;
    const target = THREE.MathUtils.clamp(frame.camera.position.z - LEAD, end, start);
    if (Number.isNaN(s.z) || still) s.z = target;
    const prev = s.z;
    s.z += (target - s.z) * (1 - Math.exp(-delta * 2.2));
    // Legs follow the ground covered, so a stop is a stop
    const moved = Math.abs(s.z - prev);
    s.phase += moved * 3.4;
    const walking = Math.min(1, moved / Math.max(delta, 1e-3) / 0.6);
    g.position.z = s.z;
    g.position.y = still ? 0 : Math.abs(Math.sin(s.phase)) * 0.035 * walking;
    // Away from the guests down the aisle, then round to face them
    const arrived = s.z <= end + 0.6;
    const want = arrived ? 0 : Math.PI;
    s.face += (want - s.face) * (still ? 1 : 1 - Math.exp(-delta * 2.5));
    if (turn.current) turn.current.rotation.y = s.face;
    const k = Math.sin(s.phase) * 0.45 * walking;
    legs.current.forEach((l, i) => {
      if (l) l.rotation.x = i % 2 ? k : -k;
    });
    swing.current.forEach((a, i) => {
      if (a) a.rotation.x = (i % 2 ? -k : k) * 0.8;
    });
    const t = frame.clock.elapsedTime;
    if (skirt.current) skirt.current.rotation.y = Math.sin(s.phase * 2) * 0.06 * walking;
    if (veil.current) veil.current.rotation.x = 0.18 + walking * 0.12 + (still ? 0 : Math.sin(t * 1.7) * 0.04);
  });

  const arm = (len: number, mat: THREE.Material) => (
    <>
      <mesh material={mat} position={[0, -len / 2, 0]}>
        <cylinderGeometry args={[0.05, 0.045, len, 6]} />
      </mesh>
      <mesh material={m.skin} position={[0, -len - 0.03, 0]}>
        <sphereGeometry args={[0.045, 6, 5]} />
      </mesh>
    </>
  );

  return (
    <group ref={root} position={[0, 0, start]}>
      <group ref={turn} rotation={[0, Math.PI, 0]}>
        {/* ---------------- the groom ---------------- */}
        <group position={[-0.34, 0, 0]}>
          {[-0.09, 0.09].map((x, i) => (
            <group
              key={x}
              position={[x, 0.72, 0]}
              ref={(l) => {
                legs.current[i] = l;
              }}
            >
              <mesh material={m.churidar} position={[0, -0.34, 0]}>
                <cylinderGeometry args={[0.065, 0.05, 0.68, 6]} />
              </mesh>
              <mesh material={m.shoe} position={[0, -0.69, 0.05]}>
                <boxGeometry args={[0.09, 0.05, 0.2]} />
              </mesh>
            </group>
          ))}
          {/* The sherwani, knee length, with a gold placket and hem */}
          <mesh material={m.sherwani} position={[0, 1.12, 0]}>
            <cylinderGeometry args={[0.19, 0.27, 0.98, 8]} />
          </mesh>
          <mesh material={m.gold} position={[0, 1.12, 0.215]} rotation={[0.08, 0, 0]}>
            <boxGeometry args={[0.04, 0.95, 0.02]} />
          </mesh>
          <mesh material={m.gold} position={[0, 0.65, 0]}>
            <cylinderGeometry args={[0.275, 0.275, 0.04, 8]} />
          </mesh>
          {/* A maroon stole over one shoulder */}
          <mesh material={m.stole} position={[-0.08, 1.3, 0]} rotation={[0, 0, 0.5]}>
            <boxGeometry args={[0.08, 0.7, 0.44]} />
          </mesh>
          <mesh material={m.skin} position={[0, 1.66, 0]}>
            <cylinderGeometry args={[0.05, 0.06, 0.1, 6]} />
          </mesh>
          <mesh material={m.skin} position={[0, 1.8, 0]}>
            <sphereGeometry args={[0.115, 8, 6]} />
          </mesh>
          {/* The safa with its gold brooch and tail */}
          <mesh material={m.safa} position={[0, 1.88, -0.01]} scale={[1.08, 0.72, 1.1]}>
            <sphereGeometry args={[0.135, 8, 6]} />
          </mesh>
          <mesh material={m.gold} position={[0, 1.92, 0.13]}>
            <sphereGeometry args={[0.03, 6, 4]} />
          </mesh>
          <mesh material={m.safa} position={[0, 1.6, -0.14]} rotation={[0.15, 0, 0]}>
            <boxGeometry args={[0.1, 0.42, 0.02]} />
          </mesh>
          {/* Outer arm swings; inner arm reaches for her hand */}
          <group
            position={[-0.23, 1.55, 0]}
            ref={(a) => {
              swing.current[0] = a;
            }}
          >
            {arm(0.52, m.sherwani)}
          </group>
          <group position={[0.21, 1.55, 0]} rotation={[-0.25, 0, 0.3]}>
            {arm(0.5, m.sherwani)}
          </group>
        </group>

        {/* ---------------- the bride ---------------- */}
        <group position={[0.34, 0, 0]}>
          <mesh ref={skirt} material={m.lehenga} position={[0, 0.5, 0]}>
            <coneGeometry args={[0.42, 1.0, 10, 1, true]} />
          </mesh>
          <mesh material={m.gold} position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.41, 0.025, 4, 14]} />
          </mesh>
          <mesh material={m.gold} position={[0, 0.98, 0]}>
            <cylinderGeometry args={[0.15, 0.15, 0.05, 8]} />
          </mesh>
          <mesh material={m.lehenga} position={[0, 1.22, 0]}>
            <cylinderGeometry args={[0.13, 0.15, 0.42, 8]} />
          </mesh>
          <mesh material={m.skin} position={[0, 1.48, 0]}>
            <cylinderGeometry args={[0.045, 0.05, 0.1, 6]} />
          </mesh>
          <mesh material={m.skin} position={[0, 1.61, 0]}>
            <sphereGeometry args={[0.105, 8, 6]} />
          </mesh>
          <mesh material={m.hair} position={[0, 1.65, -0.03]} scale={[1.05, 1, 1.05]}>
            <sphereGeometry args={[0.108, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
          </mesh>
          {/* The bun ringed with jasmine, and a long braid */}
          <mesh material={m.hair} position={[0, 1.6, -0.12]}>
            <sphereGeometry args={[0.06, 6, 5]} />
          </mesh>
          <mesh material={m.jasmine} position={[0, 1.6, -0.13]}>
            <torusGeometry args={[0.065, 0.018, 4, 12]} />
          </mesh>
          <mesh material={m.hair} position={[0, 1.3, -0.15]} rotation={[0.08, 0, 0]}>
            <cylinderGeometry args={[0.03, 0.018, 0.5, 5]} />
          </mesh>
          {/* The gold veil from her head down her back */}
          <mesh ref={veil} material={m.veil} position={[0, 1.3, -0.06]} rotation={[0.2, 0, 0]}>
            <cylinderGeometry args={[0.12, 0.3, 0.9, 10, 1, true, Math.PI * 0.6, Math.PI * 0.8]} />
          </mesh>
          <group position={[0.17, 1.4, 0]} ref={(a) => void (swing.current[1] = a)}>
            {arm(0.46, m.skin)}
          </group>
          <group position={[-0.17, 1.4, 0]} rotation={[-0.25, 0, -0.32]}>
            {arm(0.44, m.skin)}
          </group>
        </group>
      </group>
    </group>
  );
}
