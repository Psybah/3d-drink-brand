import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Round PET yogurt-drink bottle, modelled procedurally: a circular cross-section
 * lofted along a profile with a rounded base, tall body, domed shoulder, a short
 * wide neck and a flat, wide ribbed cap. Units: the body is 1.0 across.
 * Two sizes share the same shoulder/neck/cap and differ in body height.
 */
export type BottleSize = "500" | "250";

interface Spec {
  A: number; // body radius
  BASE: number; // height of the rounded base edge
  BODY_TOP: number;
  SHOULDER_TOP: number;
  NECK_A: number;
  NECK_TOP: number;
  CAP_BOTTOM: number;
  CAP_TOP: number;
  CAP_R: number;
  LABEL_Y0: number;
  LABEL_Y1: number;
}

const SHOULDER = 0.4; // dome height
const NECK = 0.06; // neck visible between shoulder and cap (short)
const CAP_H = 0.21; // flat cap

function spec(size: BottleSize): Spec {
  const BODY_TOP = size === "500" ? 2.3 : 1.22;
  const SHOULDER_TOP = BODY_TOP + SHOULDER;
  const NECK_TOP = SHOULDER_TOP + NECK + 0.04; // neck runs a little way under the cap
  const CAP_BOTTOM = SHOULDER_TOP + NECK;
  return {
    A: 0.5,
    BASE: 0.09,
    BODY_TOP,
    SHOULDER_TOP,
    NECK_A: 0.27,
    NECK_TOP,
    CAP_BOTTOM,
    CAP_TOP: CAP_BOTTOM + CAP_H,
    CAP_R: 0.305, // fits snugly around the neck
    LABEL_Y0: 0.16,
    LABEL_Y1: BODY_TOP - 0.06,
  };
}

/** Height of each bottle (base to cap top), used by the scene layouts. */
export const BOTTLE_HEIGHTS: Record<BottleSize, number> = {
  "500": spec("500").CAP_TOP,
  "250": spec("250").CAP_TOP,
};
export const BOTTLE_HEIGHT = BOTTLE_HEIGHTS["500"];

const SEG = 128;

/** radius of the profile at height y */
function radiusAt(S: Spec, y: number) {
  const { A, BASE, BODY_TOP, SHOULDER_TOP, NECK_A } = S;
  if (y < BASE) {
    // quarter-round bottom edge
    const t = y / BASE;
    return A - BASE + Math.sqrt(Math.max(0, BASE * BASE - (BASE * (1 - t)) ** 2));
  }
  if (y <= BODY_TOP) return A;
  if (y <= SHOULDER_TOP) {
    // domed shoulder: a superellipse quarter that ends almost flat into the neck
    const s = (y - BODY_TOP) / (SHOULDER_TOP - BODY_TOP);
    const p = 2.3;
    return NECK_A + (A - NECK_A) * Math.pow(Math.max(0, 1 - Math.pow(s, p)), 1 / p);
  }
  return NECK_A;
}

/** circle point, arclength-parametrised, seam at the back, front centre at t = 0.5 */
function circlePoint(a: number, t: number, out: THREE.Vector2) {
  const th = t * Math.PI * 2;
  return out.set(-Math.sin(th) * a, -Math.cos(th) * a);
}

interface LoftOpts {
  ys: number[];
  scale?: number;
  t0?: number;
  t1?: number;
  segments?: number;
  uvMode?: "grid" | "label";
}

function loft(S: Spec, { ys, scale = 1, t0 = 0, t1 = 1, segments = SEG, uvMode = "grid" }: LoftOpts) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const p = new THREE.Vector2();
  const N = ys.length;
  const y0 = ys[0];
  const y1 = ys[N - 1];
  for (let j = 0; j < N; j++) {
    const y = ys[j];
    const a = radiusAt(S, y);
    for (let k = 0; k <= segments; k++) {
      const t = t0 + ((t1 - t0) * k) / segments;
      circlePoint(a * scale, t, p);
      pos.push(p.x, y, p.y);
      if (uvMode === "label") uv.push(k / segments, (y - y0) / (y1 - y0));
      else uv.push(k / segments, j / (N - 1));
    }
  }
  const row = segments + 1;
  for (let j = 0; j < N - 1; j++) {
    for (let k = 0; k < segments; k++) {
      const a = j * row + k;
      const b = (j + 1) * row + k;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  ensureOutward(g);
  if (t0 === 0 && t1 === 1) fixSeam(g, N, row);
  return g;
}

/** Flip winding if normals point inward (checked at the front-most vertex). */
function ensureOutward(g: THREE.BufferGeometry) {
  const pos = g.attributes.position;
  const nrm = g.attributes.normal;
  let best = 0;
  let bz = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getZ(i) > bz) {
      bz = pos.getZ(i);
      best = i;
    }
  }
  if (nrm.getZ(best) < 0) {
    const arr = g.index!.array as Uint16Array | Uint32Array;
    for (let i = 0; i < arr.length; i += 3) {
      const t = arr[i + 1];
      arr[i + 1] = arr[i + 2];
      arr[i + 2] = t;
    }
    g.index!.needsUpdate = true;
    g.computeVertexNormals();
  }
}

function fixSeam(g: THREE.BufferGeometry, rows: number, row: number) {
  const n = g.attributes.normal as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const w = new THREE.Vector3();
  for (let j = 0; j < rows; j++) {
    const a = j * row;
    const b = j * row + row - 1;
    v.fromBufferAttribute(n, a);
    w.fromBufferAttribute(n, b);
    v.add(w).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }
  n.needsUpdate = true;
}

/** Flat disc closing the loft at height y. */
function capDisc(S: Spec, y: number, scale: number, up: boolean) {
  const g = new THREE.CircleGeometry(radiusAt(S, y) * scale, 96);
  g.rotateX(up ? -Math.PI / 2 : Math.PI / 2);
  g.translate(0, y, 0);
  return g;
}

function sampleYs(S: Spec, from: number, to: number) {
  const ys = new Set<number>();
  const add = (y: number) => {
    if (y >= from - 1e-6 && y <= to + 1e-6) ys.add(+y.toFixed(5));
  };
  for (let i = 0; i <= 10; i++) add((S.BASE * i) / 10);
  for (let y = 0.2; y < S.BODY_TOP; y += 0.2) add(y);
  add(S.BODY_TOP);
  for (let i = 1; i <= 40; i++) add(S.BODY_TOP + ((S.SHOULDER_TOP - S.BODY_TOP) * i) / 40);
  add(S.NECK_TOP);
  add(from);
  add(to);
  return [...ys].sort((a, b) => a - b);
}

const cache = new Map<BottleSize, ReturnType<typeof build>>();
export function makeBottleGeometries(size: BottleSize = "500") {
  if (!cache.has(size)) cache.set(size, build(size));
  return cache.get(size)!;
}

function build(size: BottleSize) {
  const S = spec(size);
  const centre = S.CAP_TOP / 2;

  // the bottle body is the (opaque) drink itself: matte PET filled to the neck
  const body = mergeGeometries([
    loft(S, { ys: sampleYs(S, 0, S.NECK_TOP) }),
    capDisc(S, 0, 1, false),
  ]);

  // printed label wraps ~140° of the front
  const half = 140 / 360 / 2;
  const dense: number[] = [];
  for (let i = 0; i <= 24; i++) dense.push(S.LABEL_Y0 + ((S.LABEL_Y1 - S.LABEL_Y0) * i) / 24);
  const label = loft(S, { ys: dense, scale: 1.004, t0: 0.5 - half, t1: 0.5 + half, segments: 72, uvMode: "label" });

  // cap: wide and flat, fine vertical ribs, softly rounded top edge
  const sideH = CAP_H - 0.03;
  const side = new THREE.CylinderGeometry(S.CAP_R, S.CAP_R * 1.01, sideH, 220, 4, true);
  const sp = side.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i);
    const z = sp.getZ(i);
    const ang = Math.atan2(z, x);
    const rib = 1 + 0.012 * Math.pow(Math.abs(Math.cos(ang * 70)), 0.6);
    sp.setXYZ(i, x * rib, sp.getY(i), z * rib);
  }
  side.computeVertexNormals();
  side.translate(0, S.CAP_BOTTOM + sideH / 2, 0);
  const topPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * (Math.PI / 2);
    topPts.push(new THREE.Vector2(S.CAP_R - 0.03 + Math.cos(a) * 0.03, S.CAP_TOP - 0.03 + Math.sin(a) * 0.03));
  }
  topPts.push(new THREE.Vector2(0, S.CAP_TOP));
  const top = new THREE.LatheGeometry(topPts, 120);
  top.deleteAttribute("uv");
  side.deleteAttribute("uv");
  const cap = mergeGeometries([side, top]);

  // tamper ring under the cap
  const ring = new THREE.TorusGeometry(S.CAP_R - 0.01, 0.018, 10, 96);
  ring.rotateX(Math.PI / 2);
  ring.scale(1, 0.6, 1);
  ring.translate(0, S.CAP_BOTTOM - 0.012, 0);

  for (const g of [body, label, cap, ring]) g.translate(0, -centre, 0);
  return { body, label, cap, ring, height: S.CAP_TOP };
}
