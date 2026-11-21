"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Assets } from "@/lib/assets";
import { FLAVOURS, type FruitKind } from "@/lib/flavours";
import { FRUIT_SIDE, RING_HOLE, SHAPE_OF, traceOutline, type ShapeKind } from "@/lib/painters";
import { clamp01, dwell, smoothstep, scene } from "@/lib/scene";

const CAM_Z = 14;

interface Piece {
  kind: FruitKind;
  nx: number;
  ny: number;
  z: number;
  size: number;
  rot: [number, number, number];
  spin: [number, number, number];
  group: number;
}

/** Four slices per flavour: two in full view low on either side of the bottle,
 *  two small ones close together near the top. Never more than four in view. */
const SLOTS = [
  { nx: -0.6, ny: -0.22, z: 1.6, size: 0.095, k: 0 },
  { nx: 0.62, ny: -0.3, z: 1.2, size: 0.085, k: 1 },
  { nx: -0.2, ny: 0.7, z: -2.4, size: 0.04, k: 1 },
  { nx: 0.22, ny: 0.76, z: -2.0, size: 0.035, k: 0 },
];

const PIECES: Piece[] = [];
FLAVOURS.forEach((f, gi) => {
  const kinds = f.fruits.filter((k) => k !== "leaf");
  const m = gi % 2 ? -1 : 1;
  SLOTS.forEach((s, si) => {
    PIECES.push({
      kind: kinds[s.k] ?? kinds[0],
      nx: s.nx * m,
      ny: s.ny,
      z: s.z,
      size: s.size,
      rot: [0.9 + si * 0.6, 0.4 + gi, si * 1.1],
      spin: [0.06 + si * 0.03, 0.1 + (si % 2) * 0.06, 0.04],
      group: gi,
    });
  });
});

function makeShape(kind: ShapeKind) {
  const s = new THREE.Shape();
  traceOutline(kind, s as unknown as Parameters<typeof traceOutline>[1]);
  if (kind === "ring") {
    const hole = new THREE.Path();
    hole.absarc(0, 0, RING_HOLE, 0, Math.PI * 2, true);
    s.holes.push(hole);
  }
  return s;
}

export default function Fruits({ assets }: { assets: Assets }) {
  const { camera } = useThree();

  const geos = useMemo(() => {
    const build = (kind: ShapeKind) => {
      const g = new THREE.ExtrudeGeometry(makeShape(kind), {
        depth: kind === "wedge" ? 0.36 : 0.16,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.045,
        bevelSegments: 4,
        curveSegments: 56,
      });
      g.center();
      return g;
    };
    return {
      coin: build("coin"),
      ring: build("ring"),
      wedge: build("wedge"),
      leaf: build("leaf"),
    } as Record<ShapeKind, THREE.ExtrudeGeometry>;
  }, []);

  const mats = useMemo(() => {
    const out = {} as Record<FruitKind, THREE.Material[]>;
    (Object.keys(SHAPE_OF) as FruitKind[]).forEach((k) => {
      out[k] = [
        new THREE.MeshPhysicalMaterial({
          map: assets.fruit[k],
          roughness: 0.42,
          clearcoat: 0.6,
          clearcoatRoughness: 0.3,
        }),
        new THREE.MeshPhysicalMaterial({ color: FRUIT_SIDE[k], roughness: 0.55, clearcoat: 0.25 }),
      ];
    });
    return out;
  }, [assets]);

  // one clone per piece when a real model is available
  const models = useMemo(
    () => PIECES.map((p) => assets.models[p.kind]?.clone(true) ?? null),
    [assets],
  );

  const refs = useRef<(THREE.Group | null)[]>([]);
  const scales = useRef<number[]>(PIECES.map(() => 0));

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const t = state.clock.elapsedTime;
    const vp = state.viewport.getCurrentViewport(camera, [0, 0, 0]);
    const fe = dwell(scene.flav);
    const inShowcase = smoothstep(0.45, 1, scene.hero) * (1 - smoothstep(0, 0.45, scene.shopIn));
    const narrow = Math.min(1, (vp.width / vp.height) * 1.25);

    PIECES.forEach((p, i) => {
      const m = refs.current[i];
      if (!m) return;
      const d = p.group - fe;
      const vis = clamp01(1 - Math.abs(d) * 1.8) * inShowcase;
      // incoming slices rise from below, outgoing drift up and away
      const nx = p.nx + d * 0.25 * Math.sign(p.nx);
      const ny = p.ny - d * 0.5 + Math.sin(t * 0.7 + i * 1.7) * 0.025;
      const df = (CAM_Z - p.z) / CAM_Z;
      m.position.set((nx * vp.width * df) / 2, (ny * vp.height * df) / 2, p.z);
      m.rotation.set(
        p.rot[0] + t * p.spin[0] + d * 0.8,
        p.rot[1] + t * p.spin[1],
        p.rot[2] + Math.sin(t * p.spin[2] * 3) * 0.3,
      );
      scales.current[i] = THREE.MathUtils.damp(scales.current[i], vis, 6, dt);
      const s = scales.current[i] * p.size * vp.height * narrow;
      m.scale.setScalar(Math.max(s, 1e-4));
      m.visible = scales.current[i] > 0.01;
    });
  });

  return (
    <>
      {PIECES.map((p, i) => (
        <group key={i} ref={(el) => void (refs.current[i] = el)} visible={false}>
          {models[i] ? (
            <primitive object={models[i]!} />
          ) : (
            <mesh geometry={geos[SHAPE_OF[p.kind]]} material={mats[p.kind]} />
          )}
        </group>
      ))}
    </>
  );
}
