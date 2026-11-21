"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Assets } from "@/lib/assets";
import { FLAVOURS, type FruitKind } from "@/lib/flavours";
import { FRUIT_SIDE, RING_HOLE, SHAPE_OF, traceOutline, type ShapeKind } from "@/lib/painters";
import { clamp01, dwell, easeInOutCubic, scene } from "@/lib/scene";

const CAM_Z = 14;

interface Piece {
  kind: FruitKind;
  /** normalised screen position (-1..1) */
  nx: number;
  ny: number;
  z: number;
  /** radius as a fraction of viewport height */
  size: number;
  rot: [number, number, number];
  spin: [number, number, number];
  /** -1 = hero group, 0..3 = flavour index */
  group: number;
}

const H = -1;

// hand-placed compositions — kept clear of the bottle centre and the copy blocks
const PIECES: Piece[] = [
  // hero: a light scatter of everything
  { kind: "watermelon", nx: -0.86, ny: 0.62, z: 2.5, size: 0.07, rot: [0.4, 0.3, 0.6], spin: [0.1, 0.2, 0.05], group: H },
  { kind: "tangerine", nx: 0.84, ny: 0.55, z: 1.2, size: 0.06, rot: [0.9, -0.4, 0], spin: [0.15, 0.1, 0.1], group: H },
  { kind: "leaf", nx: -0.62, ny: 0.86, z: -1.5, size: 0.05, rot: [0.2, 0.6, 1.2], spin: [0.2, 0.3, 0.1], group: H },
  { kind: "pineapple", nx: 0.62, ny: -0.1, z: -2.5, size: 0.06, rot: [1.1, 0.2, 0.3], spin: [0.1, 0.15, 0.05], group: H },
  { kind: "banana", nx: -0.7, ny: -0.05, z: -2, size: 0.045, rot: [0.6, 0.9, 0], spin: [0.2, 0.1, 0.15], group: H },
  { kind: "cucumber", nx: 0.92, ny: -0.7, z: 3.5, size: 0.06, rot: [0.3, 1.0, 0.2], spin: [0.08, 0.12, 0.1], group: H },
  { kind: "carrot", nx: -0.95, ny: -0.75, z: 3.2, size: 0.05, rot: [1.2, 0.2, 0.1], spin: [0.1, 0.2, 0.1], group: H },
];

const LAYOUT: { nx: number; ny: number; z: number; size: number }[] = [
  { nx: -0.78, ny: 0.62, z: 2.2, size: 0.085 },
  { nx: 0.7, ny: 0.68, z: 0.8, size: 0.06 },
  { nx: -0.42, ny: 0.4, z: -3, size: 0.05 },
  { nx: 0.42, ny: 0.22, z: -2.4, size: 0.055 },
  { nx: 0.9, ny: -0.05, z: 3.6, size: 0.075 },
  { nx: -0.92, ny: -0.12, z: 3.4, size: 0.07 },
  { nx: 0.3, ny: -0.42, z: -3.6, size: 0.045 },
  { nx: -0.3, ny: 0.78, z: -1, size: 0.04 },
];

FLAVOURS.forEach((f, gi) => {
  const kinds: FruitKind[] = [f.fruits[0], f.fruits[1], f.fruits[2], f.fruits[0], f.fruits[1], f.fruits[0], f.fruits[1], f.fruits[2]];
  LAYOUT.forEach((l, k) => {
    // mirror alternate flavours so each panel composes differently
    const m = gi % 2 ? -1 : 1;
    PIECES.push({
      kind: kinds[k],
      nx: l.nx * m,
      ny: l.ny,
      z: l.z,
      size: l.size * (kinds[k] === "watermelon" ? 1.15 : 1),
      rot: [0.3 + k * 0.7, 0.5 + gi, k * 0.9],
      spin: [0.08 + (k % 3) * 0.05, 0.12 + (k % 2) * 0.08, 0.05 + gi * 0.02],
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
      const thin = kind === "leaf";
      const g = new THREE.ExtrudeGeometry(makeShape(kind), {
        depth: thin ? 0.02 : kind === "wedge" ? 0.36 : 0.16,
        bevelEnabled: true,
        bevelThickness: thin ? 0.01 : 0.05,
        bevelSize: thin ? 0.01 : 0.045,
        bevelSegments: thin ? 1 : 4,
        curveSegments: 48,
      });
      g.center();
      if (kind === "leaf") {
        // gentle bend along the length
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i);
          p.setZ(i, p.getZ(i) + y * y * 0.25 - Math.abs(p.getX(i)) * 0.2);
        }
        g.computeVertexNormals();
      }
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
          clearcoat: 0.7,
          clearcoatRoughness: 0.25,
          sheen: 0.4,
        }),
        new THREE.MeshPhysicalMaterial({ color: FRUIT_SIDE[k], roughness: 0.55, clearcoat: 0.3 }),
      ];
    });
    return out;
  }, [assets]);

  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const scales = useRef<number[]>(PIECES.map(() => 0));

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const t = state.clock.elapsedTime;
    const vp = state.viewport.getCurrentViewport(camera, [0, 0, 0]);
    const fe = dwell(scene.flav);
    const heroOut = easeInOutCubic(scene.hero);
    const shopIn = easeInOutCubic(scene.shopIn);
    const inShop = scene.shopIn > 0.5 && scene.shopOut < 0.6;
    const intro = clamp01(scene.intro * 1.4 - 0.2);
    const narrow = Math.min(1, (vp.width / vp.height) * 1.25);

    PIECES.forEach((p, i) => {
      const m = refs.current[i];
      if (!m) return;
      const par = 1 + p.z * 0.09; // nearer pieces travel faster (parallax)
      let nx = p.nx;
      let ny = p.ny;
      let vis = 0;
      let zOff = 0;

      if (p.group === H) {
        ny += heroOut * 2.6 * par;
        vis = scene.hero < 1 ? intro : 0;
      } else if (inShop) {
        vis = p.group === (((Math.round(scene.shopIndex) % 4) + 4) % 4) ? 0.75 : 0;
        zOff = -4.5;
        nx *= 1.15;
      } else {
        nx += (p.group - fe) * 2 * par;
        ny += (1 - heroOut) * -2.4 * par + shopIn * 2.6 * par;
        vis = scene.hero > 0 && scene.shopIn < 1 && Math.abs(p.group - fe) < 1.4 ? 1 : 0;
      }

      const bob = Math.sin(t * 0.7 + i * 1.7) * 0.03;
      const z = p.z + zOff;
      const df = (CAM_Z - z) / CAM_Z;
      m.position.set((nx * vp.width * df) / 2, ((ny + bob) * vp.height * df) / 2, z);
      m.rotation.set(
        p.rot[0] + t * p.spin[0],
        p.rot[1] + t * p.spin[1],
        p.rot[2] + Math.sin(t * p.spin[2] * 3) * 0.3,
      );
      scales.current[i] = THREE.MathUtils.damp(scales.current[i], vis, 5, dt);
      const s = scales.current[i] * p.size * vp.height * narrow;
      m.scale.setScalar(Math.max(s, 1e-4));
      m.visible = scales.current[i] > 0.01;
    });
  });

  return (
    <>
      {PIECES.map((p, i) => (
        <mesh
          key={i}
          ref={(el) => void (refs.current[i] = el)}
          geometry={geos[SHAPE_OF[p.kind]]}
          material={mats[p.kind]}
          visible={false}
        />
      ))}
    </>
  );
}
