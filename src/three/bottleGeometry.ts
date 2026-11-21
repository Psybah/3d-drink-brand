import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Square PET juice bottle, modelled procedurally:
 * rounded-square cross-section lofted along a profile that morphs into a
 * round neck through an S-curved shoulder. Units: body is 1.0 wide.
 */
export const B = {
  A: 0.5, // body half width
  R: 0.15, // corner radius
  BODY_TOP: 1.86,
  SHOULDER_TOP: 2.3,
  NECK_A: 0.185,
  NECK_TOP: 2.5,
  CAP_BOTTOM: 2.44,
  CAP_TOP: 2.76,
  FILL: 2.27,
  LABEL_Y0: 0.26,
  LABEL_Y1: 1.78,
};
export const BOTTLE_HEIGHT = B.CAP_TOP;
export const CENTER_Y = B.CAP_TOP / 2;

const SEG = 176;

function smooth(t: number) {
  t = Math.min(1, Math.max(0, t));
  return t * t * (3 - 2 * t);
}

export function shapeAt(y: number): { a: number; r: number } {
  const { A, R, BODY_TOP, SHOULDER_TOP, NECK_A } = B;
  if (y < 0.08) {
    const t = y / 0.08;
    const a = 0.43 + 0.07 * Math.sin((t * Math.PI) / 2);
    return { a, r: 0.1 + (R - 0.1) * t };
  }
  if (y <= BODY_TOP) return { a: A, r: R };
  if (y <= SHOULDER_TOP) {
    const s = (y - BODY_TOP) / (SHOULDER_TOP - BODY_TOP);
    const a = A - (A - NECK_A) * smooth(s);
    const r = Math.min(a, R + (a - R) * smooth(s / 0.85));
    return { a, r };
  }
  return { a: NECK_A, r: NECK_A };
}

/** Rounded-square perimeter point, arclength-parametrised, seam at the back. */
function rrPoint(a: number, r: number, t: number, out: THREE.Vector2) {
  r = Math.min(r, a);
  const e = a - r;
  const q = (Math.PI * r) / 2;
  const L = 8 * e + 4 * q;
  let s = (((t + 0.5) % 1) + 1) % 1;
  s *= L;
  const segs = [e, q, 2 * e, q, 2 * e, q, 2 * e, q, e];
  let i = 0;
  while (i < segs.length - 1 && s > segs[i]) {
    s -= segs[i];
    i++;
  }
  const f = q > 0 ? s / q : 0;
  const H = Math.PI / 2;
  // real PET panels are slightly convex: highlights become strips, not full-face flashes
  const bulge = 0.026 * Math.min(1, e / (B.A - B.R));
  const bow = (u: number) => (e > 0 ? bulge * (1 - (u / e) * (u / e)) : 0);
  let x = 0;
  let z = 0;
  switch (i) {
    case 0: x = s; z = a + bow(x); break;
    case 1: { const p = H - f * H; x = e + r * Math.cos(p); z = e + r * Math.sin(p); break; }
    case 2: z = e - s; x = a + bow(z); break;
    case 3: { const p = -f * H; x = e + r * Math.cos(p); z = -e + r * Math.sin(p); break; }
    case 4: x = e - s; z = -a - bow(x); break;
    case 5: { const p = -H - f * H; x = -e + r * Math.cos(p); z = -e + r * Math.sin(p); break; }
    case 6: z = -e + s; x = -a - bow(z); break;
    case 7: { const p = -Math.PI - f * H; x = -e + r * Math.cos(p); z = e + r * Math.sin(p); break; }
    default: x = -e + s; z = a + bow(x);
  }
  return out.set(x, z);
}

function perimeterOffset(a: number, r: number) {
  const e = a - Math.min(r, a);
  const q = (Math.PI * Math.min(r, a)) / 2;
  return { e, q, L: 8 * e + 4 * q };
}

interface LoftOpts {
  ys: number[];
  scale?: number;
  t0?: number;
  t1?: number;
  segments?: number;
  uvMode?: "grid" | "label";
}

function loft({ ys, scale = 1, t0 = 0, t1 = 1, segments = SEG, uvMode = "grid" }: LoftOpts) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const p = new THREE.Vector2();
  const N = ys.length;
  const y0 = ys[0];
  const y1 = ys[N - 1];
  for (let j = 0; j < N; j++) {
    const y = ys[j];
    const { a, r } = shapeAt(y);
    for (let k = 0; k <= segments; k++) {
      const t = t0 + ((t1 - t0) * k) / segments;
      rrPoint(a * scale, r * scale, t, p);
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

/** Flip winding if normals point inward (checked at the front-centre vertex). */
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
    const index = g.index!;
    const arr = index.array as Uint16Array | Uint32Array;
    for (let i = 0; i < arr.length; i += 3) {
      const t = arr[i + 1];
      arr[i + 1] = arr[i + 2];
      arr[i + 2] = t;
    }
    index.needsUpdate = true;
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

/** Flat polygon cap closing a ring at height y (normal up or down). */
function capDisc(y: number, scale: number, up: boolean) {
  const { a, r } = shapeAt(y);
  const p = new THREE.Vector2();
  const pos: number[] = [0, y, 0];
  const nrm: number[] = [0, up ? 1 : -1, 0];
  const uv: number[] = [0.5, 0.5];
  const seg = 96;
  for (let k = 0; k <= seg; k++) {
    rrPoint(a * scale, r * scale, k / seg, p);
    pos.push(p.x, y, p.y);
    nrm.push(0, up ? 1 : -1, 0);
    uv.push(0.5 + p.x, 0.5 + p.y);
  }
  const idx: number[] = [];
  for (let k = 1; k <= seg; k++) {
    if (up) idx.push(0, k + 1, k);
    else idx.push(0, k, k + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  // make sure winding agrees with the stated normal
  g.computeVertexNormals();
  const ny = g.attributes.normal.getY(0);
  if ((ny > 0) !== up) {
    const arr = g.index!.array as Uint16Array;
    for (let i = 0; i < arr.length; i += 3) {
      const t = arr[i + 1];
      arr[i + 1] = arr[i + 2];
      arr[i + 2] = t;
    }
    g.computeVertexNormals();
  }
  return g;
}

function sampleYs(from: number, to: number) {
  const ys = new Set<number>();
  const add = (y: number) => {
    if (y >= from - 1e-6 && y <= to + 1e-6) ys.add(+y.toFixed(5));
  };
  [0, 0.006, 0.016, 0.03, 0.047, 0.065, 0.08].forEach(add);
  for (let y = 0.2; y < B.BODY_TOP; y += 0.2) add(y);
  add(B.BODY_TOP);
  for (let i = 1; i <= 36; i++) add(B.BODY_TOP + ((B.SHOULDER_TOP - B.BODY_TOP) * i) / 36);
  add(B.SHOULDER_TOP + 0.04);
  add(B.NECK_TOP);
  add(from);
  add(to);
  return [...ys].sort((a, b) => a - b);
}

const toCenter = (g: THREE.BufferGeometry) => g.translate(0, -CENTER_Y, 0);

export function makeBottleGeometries() {
  const shell = mergeGeometries([loft({ ys: sampleYs(0, B.NECK_TOP) }), capDisc(0, 1, false)]);
  const liquid = mergeGeometries([
    loft({ ys: sampleYs(0.035, B.FILL), scale: 0.955 }),
    capDisc(0.035, 0.955, false),
    capDisc(B.FILL, 0.955, true),
  ]);

  // label band on the front face (+z): front face plus half of each corner
  const { e, q, L } = perimeterOffset(B.A, B.R);
  const half = (e + q * 0.42) / L;
  const labelYs = sampleYs(B.LABEL_Y0, B.LABEL_Y1).filter((y) => y >= B.LABEL_Y0 && y <= B.LABEL_Y1);
  const dense: number[] = [];
  for (let i = 0; i <= 16; i++) dense.push(B.LABEL_Y0 + ((B.LABEL_Y1 - B.LABEL_Y0) * i) / 16);
  const label = loft({
    ys: [...new Set([...labelYs, ...dense])].sort((a, b) => a - b),
    scale: 1.006,
    t0: 0.5 - half,
    t1: 0.5 + half,
    segments: 64,
    uvMode: "label",
  });

  // cap: ribbed side + rounded top
  const capH = B.CAP_TOP - B.CAP_BOTTOM;
  const side = new THREE.CylinderGeometry(0.235, 0.235, capH - 0.03, 180, 6, true);
  const sp = side.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i);
    const z = sp.getZ(i);
    const ang = Math.atan2(z, x);
    const rib = 1 + 0.022 * Math.pow(Math.abs(Math.cos(ang * 45)), 0.5);
    sp.setXYZ(i, x * rib, sp.getY(i), z * rib);
  }
  side.computeVertexNormals();
  side.translate(0, B.CAP_BOTTOM + (capH - 0.03) / 2, 0);
  const topPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * (Math.PI / 2);
    topPts.push(new THREE.Vector2(0.205 + Math.cos(a) * 0.035, B.CAP_TOP - 0.035 + Math.sin(a) * 0.035));
  }
  topPts.push(new THREE.Vector2(0, B.CAP_TOP));
  const top = new THREE.LatheGeometry(topPts, 96);
  top.deleteAttribute("uv");
  side.deleteAttribute("uv");
  const cap = mergeGeometries([side, top]);

  const ring = new THREE.TorusGeometry(0.205, 0.022, 12, 64);
  ring.rotateX(Math.PI / 2);
  ring.scale(1, 0.55, 1);
  ring.translate(0, B.CAP_BOTTOM - 0.035, 0);

  [shell, liquid, label, cap, ring].forEach(toCenter);
  return { shell, liquid, label, cap, ring };
}
