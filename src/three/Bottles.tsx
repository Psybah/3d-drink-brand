"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import { COMBOS, FLAVOURS, FLAVOUR_BY_ID, type FlavourId } from "@/lib/flavours";
import { clamp01, dwell, easeInOutCubic, easeOutExpo, lerp, scene, smoothstep } from "@/lib/scene";
import { useUI } from "@/lib/store";
import type { Assets } from "@/lib/assets";
import { BOTTLE_HEIGHT, makeBottleGeometries } from "./bottleGeometry";

const N = 5;
const TAU = Math.PI * 2;

/** Which flavour each instance plays in the shop ring. Instance 0 is the showcase
 *  bottle: it ends the flavour showcase as Liquid bliss and carries straight into the ring. */
const SHOP_FLAV = [3, 0, 1, 2];

interface Target {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  s: number;
  ground: number;
  flavour: FlavourId;
  k: number;
  /** scroll-scrubbed spin: flavour follows the bottle's actual rotation */
  spin: boolean;
}

const T = (): Target => ({
  x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, ground: 0, flavour: "red", k: 7, spin: false,
});

function mix(a: Target, b: Target, t: number, out: Target) {
  // shortest-path yaw so phase changes never unwind several turns
  b.ry += TAU * Math.round((a.ry - b.ry) / TAU);
  out.x = lerp(a.x, b.x, t);
  out.y = lerp(a.y, b.y, t);
  out.z = lerp(a.z, b.z, t);
  out.rx = lerp(a.rx, b.rx, t);
  out.ry = lerp(a.ry, b.ry, t);
  out.rz = lerp(a.rz, b.rz, t);
  out.s = lerp(a.s, b.s, t);
  out.ground = lerp(a.ground, b.ground, t);
  out.k = lerp(a.k, b.k, t);
  out.flavour = t < 0.5 ? a.flavour : b.flavour;
  out.spin = t < 0.5 ? a.spin : b.spin;
  return out;
}

const wrap = (v: number, n: number) => {
  const h = n / 2;
  return ((((v + h) % n) + n) % n) - h;
};

/** Kraft carton (bottle units). Bottles lie side by side, labels up. */
const BOX = { slot: 1.1, w: 5 * 1.1 + 0.14, l: 3.1, h: 1.12, t: 0.05 };
const BOX_ROT = new THREE.Euler(0.98, -0.5, 0.06);
const BOX_Q = new THREE.Quaternion().setFromEuler(BOX_ROT);
const LYING_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const STATIC_E = new THREE.Euler().setFromQuaternion(BOX_Q.clone().multiply(LYING_Q), "XYZ");

interface Inst {
  pos: THREE.Vector3;
  rot: THREE.Vector3;
  s: number;
  ground: number;
  flavour: FlavourId;
  swap: number; // -1 idle, else 0..1
  swapTo: FlavourId;
  vx: number;
  vy: number;
  prevX: number;
  prevY: number;
}

/** Fake liquid thickness: darker towards silhouette edges, like light travelling through juice. */
function thickLiquid(m: THREE.MeshPhysicalMaterial) {
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float facing = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
       outgoingLight *= mix(0.62, 1.08, pow(facing, 0.8));
       #include <opaque_fragment>`,
    );
  };
  return m;
}

export default function Bottles({ assets }: { assets: Assets }) {
  const geo = useMemo(() => makeBottleGeometries(), []);
  const { camera } = useThree();

  const white = useMemo(() => {
    const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    t.needsUpdate = true;
    return t;
  }, []);

  const shared = useMemo(() => {
    // clear PET: pure additive reflections that never write alpha
    const shell = new THREE.MeshPhysicalMaterial({
      color: "#000000",
      roughness: 0.06,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.5,
      transparent: true,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
      depthWrite: false,
    });
    // fresnel rim: the clear plastic reads at its silhouette instead of disappearing
    const rim = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uStrength: { value: 0.6 }, uBase: { value: 0.05 } },
      vertexShader: `
        varying vec3 vN; varying vec3 vV;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform float uStrength; uniform float uBase;
        varying vec3 vN; varying vec3 vV;
        void main() {
          float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
          gl_FragColor = vec4(1.0, 1.0, 1.0, pow(f, 2.4) * uStrength + uBase);
        }`,
    });
    const cap = new THREE.MeshPhysicalMaterial({
      color: "#121014",
      roughness: 0.4,
      clearcoat: 0.5,
      clearcoatRoughness: 0.35,
    });
    const shadow = new THREE.MeshBasicMaterial({
      map: assets.shadow,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    });
    return { shell, rim, cap, shadow };
  }, [assets]);

  const per = useMemo(
    () =>
      Array.from({ length: N }, (_, i) => {
        const f = FLAVOURS[Math.min(i, 3)];
        const liquid = thickLiquid(
          new THREE.MeshPhysicalMaterial({
            color: f.liquid,
            roughness: f.id === "bliss" ? 0.62 : 0.28,
            clearcoat: 0.35,
            clearcoatRoughness: 0.25,
            map: f.id === "bliss" ? assets.speckle : white,
            emissive: new THREE.Color(f.liquid),
            emissiveIntensity: 0.12,
          }),
        );
        const label = new THREE.MeshStandardMaterial({
          map: assets.labels[f.id],
          transparent: true,
          alphaTest: 0.04,
          roughness: 0.55,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
        });
        const shadow = shared.shadow.clone();
        return { liquid, label, shadow };
      }),
    [assets, shared, white],
  );

  const insts = useRef<Inst[]>(
    Array.from({ length: N }, (_, i) => ({
      pos: new THREE.Vector3(0, -20, 0),
      rot: new THREE.Vector3(),
      s: 1,
      ground: 0,
      flavour: FLAVOURS[Math.min(i, 3)].id,
      swap: -1,
      swapTo: FLAVOURS[Math.min(i, 3)].id,
      vx: 0,
      vy: 0,
      prevX: 0,
      prevY: -20,
    })),
  );

  const groups = useRef<(THREE.Group | null)[]>([]);
  const spinners = useRef<(THREE.Group | null)[]>([]);
  const shadows = useRef<(THREE.Mesh | null)[]>([]);
  const boxRef = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);

  const drop = useRef<{ v: number[]; step: number; leaving: boolean; enterAt: number; wait?: gsap.core.Tween }>({
    v: [0, 0, 0, 0, 0],
    step: -1,
    leaving: false,
    enterAt: 0,
  });
  const box = useRef({ k: 0, lid: 0, q: new THREE.Quaternion(), bq: new THREE.Quaternion(), e: new THREE.Euler() });

  const scratch = useMemo(
    () => ({ a: T(), b: T(), out: T(), v: new THREE.Vector3(), q: new THREE.Quaternion(), color: new THREE.Color() }),
    [],
  );

  const carton = useMemo(() => {
    const outer = new THREE.MeshStandardMaterial({ map: assets.kraft, roughness: 0.92 });
    const inner = new THREE.MeshStandardMaterial({ map: assets.kraft, color: "#cdb391", roughness: 0.95 });
    const edge = new THREE.MeshStandardMaterial({ map: assets.kraft, color: "#e7d2b4", roughness: 0.9 });
    const face = new THREE.MeshStandardMaterial({ map: assets.cartonFace, roughness: 0.9 });
    const lidFace = new THREE.MeshStandardMaterial({ map: assets.cartonLid, roughness: 0.9 });
    return { outer, inner, edge, face, lidFace };
  }, [assets]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const time = state.clock.elapsedTime;
    const vp = state.viewport.getCurrentViewport(camera, [0, 0, 0]);
    const vw = vp.width;
    const vh = vp.height;
    const portrait = vw / vh < 0.85;
    const unit = vh / BOTTLE_HEIGHT;
    const ui = useUI.getState();
    const px = scene.pointer.x;
    const py = scene.pointer.y;
    const fe = dwell(scene.flav);

    // combo step + carton choreography
    //  enter: bottles rise above the carton → carton pops in → lid opens → bottles drop in
    //  leave: bottles lift straight up out → lid closes, carton shrinks → bottles go to Trio
    const step = scene.combo < 0.34 ? 0 : scene.combo < 0.67 ? 1 : 2;
    const d = drop.current;
    if (step !== d.step) {
      gsap.killTweensOf(d.v);
      d.wait?.kill();
      if (step === 2) {
        d.leaving = false;
        d.enterAt = time;
        d.v.fill(0);
        gsap.to(d.v, {
          0: 1, 1: 1, 2: 1, 3: 1, 4: 1,
          duration: 1.1,
          ease: "bounce.out",
          delay: 1.15,
          stagger: 0.12,
        } as gsap.TweenVars);
      } else if (d.step === 2 && d.v.some((v) => v > 0.02)) {
        d.leaving = true;
        gsap.to(d.v, {
          0: 0, 1: 0, 2: 0, 3: 0, 4: 0,
          duration: 0.5,
          ease: "power2.in",
          stagger: 0.04,
          onComplete: () => {
            // hover above while the carton closes and shrinks, then head to the line-up
            d.wait = gsap.delayedCall(0.45, () => (d.leaving = false));
          },
        } as gsap.TweenVars);
      } else {
        d.leaving = false;
        d.v.fill(0);
      }
      d.step = step;
    }
    const layoutStep = d.leaving ? 2 : step;

    /* ---------------- layouts ---------------- */

    const hidden = (i: number, o: Target, flavour: FlavourId) => {
      o.x = (i - 2) * 1.2;
      o.y = -vh * 1.4;
      o.z = 0;
      o.rx = o.ry = o.rz = 0;
      o.ground = 0;
      o.k = 6;
      o.flavour = flavour;
      o.spin = false;
      return o;
    };
    const shopFlavour = (i: number) => FLAVOURS[SHOP_FLAV[i] ?? 3].id;

    const hero = (i: number, o: Target) => {
      if (i > 3) return hidden(i, o, "bliss");
      const s = Math.min(0.8 * unit, vw / (portrait ? 3.9 : 4.9));
      const h = s * BOTTLE_HEIGHT;
      const xs = [-1.5, -0.5, 0.5, 1.5];
      const x = xs[i] * 1.18 * s;
      const Rr = 4.6 * s;
      const phi = Math.atan2(x, Rr);
      const topY = portrait ? -0.06 * vh : 0.04 * vh;
      const order = [2, 0, 1, 3][i];
      const intro = easeOutExpo(clamp01((scene.intro - order * 0.07) / 0.72));
      o.x = x + px * 0.12 * (1 + Math.abs(xs[i]) * 0.2);
      o.y =
        topY - h / 2 - (Rr - Math.sqrt(Rr * Rr - x * x)) * 1.6 +
        Math.sin(time * 0.9 + i * 1.3) * 0.035 * s -
        (1 - intro) * vh * 1.05;
      o.z = Math.abs(xs[i]) < 1 ? 0.35 : -0.35;
      o.rz = -phi * 1.15 + Math.sin(time * 0.55 + i) * 0.012;
      o.ry = phi * 0.7 + px * 0.28 + Math.sin(time * 0.4 + i * 2) * 0.05;
      o.rx = -py * 0.06;
      o.s = s;
      o.ground = 0;
      o.flavour = FLAVOURS[i].id;
      o.k = 7;
      o.spin = false;
      return o;
    };

    /** flavour showcase: one bottle, centre stage, one full turn per flavour */
    const flavL = (i: number, f: number, o: Target) => {
      if (i !== 0) return hidden(i, o, shopFlavour(i));
      const s = portrait ? Math.min(0.5 * unit, vw * 0.44) : Math.min(0.68 * unit, vw * 0.3);
      const fr = f - Math.floor(f);
      const lean = Math.sin(fr * Math.PI) * (Math.floor(f) % 2 ? -1 : 1);
      o.x = px * 0.12;
      o.y = (portrait ? 0.1 : -0.01) * vh + Math.sin(time * 0.8) * 0.04 * s + Math.sin(fr * Math.PI) * 0.06 * vh;
      o.z = Math.sin(fr * Math.PI) * 0.8;
      o.ry = f * TAU + px * 0.25 + Math.sin(time * 0.5) * 0.06;
      o.rz = lean * 0.12;
      o.rx = -py * 0.08;
      o.s = s;
      o.ground = 0;
      o.flavour = FLAVOURS[Math.max(0, Math.min(3, Math.round(f)))].id;
      o.k = 9;
      o.spin = true;
      return o;
    };

    const shopL = (i: number, o: Target) => {
      if (i > 3) return hidden(i, o, "bliss");
      const fi = SHOP_FLAV[i];
      const d = wrap(fi - scene.shopIndex, 4);
      const ang = d * (Math.PI / 2);
      const p = clamp01(1 - Math.abs(d));
      const base = Math.min(0.46 * unit, vw * (portrait ? 0.28 : 0.22));
      const back = clamp01(Math.abs(d) - 1);
      const s = base * (0.6 + 0.4 * p) * (1 - back * 0.35);
      const floor = (portrait ? -0.1 : -0.17) * vh;
      const rx = Math.min(vw * (portrait ? 0.36 : 0.3), 4.6);
      o.x = Math.sin(ang) * rx;
      o.z = (Math.cos(ang) - 1) * 2.6 + p * 0.9;
      o.y = floor + (s * BOTTLE_HEIGHT) / 2 + p * 0.08 + Math.sin(time * 1.1 + i) * 0.02 * p;
      o.ry = -ang * 0.35 + p * (Math.sin(time * 0.6) * 0.45 + px * 0.25);
      o.rz = 0;
      o.rx = -py * 0.04 * p;
      o.s = s;
      o.ground = (1 - back) * (0.3 + p * 0.3);
      o.flavour = FLAVOURS[fi].id;
      o.k = 6;
      o.spin = false;
      return o;
    };

    const comboOffsetX = portrait ? 0 : vw * 0.15;
    const comboOffsetY = portrait ? vh * 0.12 : 0;
    const comboBase = Math.min(0.5 * unit, vw * (portrait ? 0.24 : 0.14));
    const sb = Math.min(comboBase * 0.95, (vw * (portrait ? 0.62 : 0.3)) / BOX.w);
    const boxPos = scratch.v.set(comboOffsetX, (portrait ? 0.04 : -0.06) * vh + comboOffsetY, 0).clone();

    // carton life-cycle: pop in → lid opens → bottles drop in.
    // exit: lid closes over the bottles, then the carton twirls and shrinks away.
    const bs = box.current;
    const D0 = THREE.MathUtils.damp;
    if (scene.outro > 0) {
      // end of the bundles pin: the lid closes and the carton stays, packed
      bs.lid = 1 - smoothstep(0.0, 0.6, scene.outro);
      bs.k = D0(bs.k, 1, 6, dt);
    } else if (scene.shopOut >= 1 && step === 2 && !d.leaving) {
      // carton appears only once the bottles have lifted clear above it
      const grow = time - d.enterAt > 0.45 ? 1 : bs.k;
      bs.k = D0(bs.k, grow, 6, dt);
      bs.lid = D0(bs.lid, bs.k > 0.85 ? 1 : 0, 3.6, dt);
    } else if (d.leaving && Math.max(...d.v) > 0.3) {
      // bottles still inside: hold the carton open until they're out
    } else {
      bs.lid = D0(bs.lid, 0, 8, dt);
      if (bs.lid < 0.15) bs.k = D0(bs.k, 0, 8, dt);
    }
    const kEase = 1 - Math.pow(1 - bs.k, 3);
    bs.q.copy(BOX_Q).multiply(scratch.q.setFromAxisAngle(Y_AXIS, (1 - bs.k) * 1.1));
    bs.bq.copy(bs.q).multiply(LYING_Q);
    bs.e.setFromQuaternion(bs.bq, "XYZ");
    const boxScale = sb * kEase;
    boxPos.y += (1 - bs.k) * 0.06 * vh;
    // ride up with the bundles card once it scrolls past its pin
    boxPos.y += scene.comboLift * vh;

    const comboL = (i: number, o: Target, st: number) => {
      const floor = (portrait ? -0.06 : -0.25) * vh + comboOffsetY;
      o.rx = 0;
      o.rz = 0;
      o.ground = 0.45;
      o.k = 6;
      o.spin = false;
      if (st === 0 || st === 1) {
        const n = st === 0 ? 2 : 3;
        const sel = st === 0 ? ui.duo : ui.trio;
        const c = i - (n - 1) / 2;
        const s = comboBase * (st === 0 ? 1.08 : 1);
        if (i >= n) {
          // unused bottles shrink away in place instead of sinking off-screen
          o.x = comboOffsetX + c * 1.22 * s;
          o.y = floor + (s * BOTTLE_HEIGHT) / 2;
          o.z = -1;
          o.ry = 0;
          o.s = 0.0001;
          o.ground = 0;
          o.flavour = sel[0] ?? "red";
          return o;
        }
        o.x = comboOffsetX + c * 1.22 * s;
        o.z = st === 1 && c === 0 ? 0.5 : 0;
        o.y = floor + (s * BOTTLE_HEIGHT) / 2 + Math.sin(time + i) * 0.02;
        o.ry = -c * 0.38 + px * 0.2;
        o.rz = -c * 0.05;
        o.s = s;
        o.flavour = sel[i] ?? "red";
        return o;
      }
      // carton: lying side by side, labels up, seen from a skewed aerial angle
      const local = new THREE.Vector3(
        (i - 2) * BOX.slot,
        BOX.t + 0.5 + (1 - drop.current.v[i]) * 3.4,
        0.05,
      );
      // follow the live (scaling / twirling) carton only while actually inside it;
      // above it, bottles keep full size in the carton's resting frame
      const inside = drop.current.v[i] > 0.02 || scene.outro > 0;
      const sc = inside ? boxScale : sb;
      const e = inside ? bs.e : STATIC_E;
      local.multiplyScalar(sc).applyQuaternion(inside ? bs.q : BOX_Q).add(boxPos);
      o.x = local.x;
      o.y = local.y;
      o.z = local.z;
      o.rx = e.x;
      o.ry = e.y;
      o.rz = e.z;
      o.s = Math.max(sc, 0.0001);
      o.ground = 0;
      // locked to the carton whenever any part of the bottle could be inside it
      o.k = drop.current.v[i] > 0.02 || scene.outro > 0 || drop.current.leaving ? 1e4 : 9;
      o.flavour = COMBOS[2].fixed![i];
      return o;
    };

    /* ---------------- per bottle ---------------- */

    const { a, b, out } = scratch;
    for (let i = 0; i < N; i++) {
      const g = groups.current[i];
      const spin = spinners.current[i];
      const sh = shadows.current[i];
      if (!g || !spin || !sh) continue;
      const inst = insts.current[i];
      a.s = b.s = inst.s || 1;

      let tgt: Target;
      if (scene.outro > 0) {
        tgt = comboL(i, a, 2); // stay in the carton; it closes and shrinks away
      } else if (scene.shopOut >= 1) {
        tgt = comboL(i, a, layoutStep);
      } else if (scene.shopOut > 0) {
        shopL(i, a);
        comboL(i, b, 0);
        tgt = mix(a, b, easeInOutCubic(scene.shopOut), out);
      } else if (scene.shopIn > 0) {
        flavL(i, 3, a);
        shopL(i, b);
        tgt = mix(a, b, easeInOutCubic(scene.shopIn), out);
      } else if (scene.hero < 1) {
        hero(i, a);
        flavL(i, 0, b);
        tgt = mix(a, b, easeInOutCubic(scene.hero), out);
      } else {
        tgt = flavL(i, fe, a);
      }

      if (!tgt.spin) {
        // shortest path to the target yaw from where the bottle actually is
        tgt.ry += TAU * Math.round((inst.rot.y - tgt.ry) / TAU);
      }

      // flavour change
      let swapSpin = 0;
      let swapPulse = 0;
      const applyFlavour = (id: FlavourId) => {
        inst.flavour = id;
        const f = FLAVOUR_BY_ID[id];
        per[i].label.map = assets.labels[f.id];
        per[i].liquid.map = f.id === "bliss" ? assets.speckle : white;
      };
      if (tgt.spin) {
        // label swaps while the bottle's back faces the camera (half-turn)
        const id = FLAVOURS[Math.max(0, Math.min(3, Math.round(inst.rot.y / TAU)))].id;
        if (id !== inst.flavour) applyFlavour(id);
        inst.swap = -1;
      } else if (tgt.flavour !== inst.flavour && inst.swap < 0) {
        if (!g.visible) applyFlavour(tgt.flavour);
        else {
          inst.swap = 0;
          inst.swapTo = tgt.flavour;
        }
      }
      if (inst.swap >= 0) {
        inst.swap = Math.min(1, inst.swap + dt / 0.75);
        swapSpin = easeInOutCubic(inst.swap) * TAU;
        swapPulse = Math.sin(inst.swap * Math.PI) * 0.08;
        if (inst.swap >= 0.5 && inst.flavour !== inst.swapTo) applyFlavour(inst.swapTo);
        if (inst.swap >= 1) inst.swap = -1;
      }

      const k = tgt.k;
      const D = THREE.MathUtils.damp;
      inst.pos.set(D(inst.pos.x, tgt.x, k, dt), D(inst.pos.y, tgt.y, k, dt), D(inst.pos.z, tgt.z, k, dt));
      inst.rot.set(D(inst.rot.x, tgt.rx, k, dt), D(inst.rot.y, tgt.ry, k, dt), D(inst.rot.z, tgt.rz, k, dt));
      inst.s = D(inst.s, tgt.s, k, dt);
      inst.ground = D(inst.ground, tgt.ground, 6, dt);

      // motion-driven sway
      const vx = (inst.pos.x - inst.prevX) / Math.max(dt, 1e-4);
      const vy = (inst.pos.y - inst.prevY) / Math.max(dt, 1e-4);
      inst.prevX = inst.pos.x;
      inst.prevY = inst.pos.y;
      inst.vx = D(inst.vx, vx, 6, dt);
      inst.vy = D(inst.vy, vy, 6, dt);
      const calm = (step === 2 || d.leaving) && scene.shopOut >= 1 ? 0 : 1; // no sway near the carton
      const swayZ = THREE.MathUtils.clamp(-inst.vx * 0.035, -0.35, 0.35) * calm;
      const swayX = THREE.MathUtils.clamp(inst.vy * 0.012, -0.2, 0.2) * calm;

      g.position.copy(inst.pos);
      g.rotation.set(inst.rot.x + swayX, inst.rot.y, inst.rot.z + swayZ);
      g.scale.setScalar(inst.s * (1 - swapPulse));
      spin.rotation.y = swapSpin;
      g.visible = inst.pos.y + (inst.s * BOTTLE_HEIGHT) / 2 > -vh * 0.62 && inst.pos.y < vh * 1.2;

      const f = FLAVOUR_BY_ID[inst.flavour];
      scratch.color.set(f.liquid);
      const kc = 1 - Math.exp(-7 * dt);
      per[i].liquid.color.lerp(scratch.color, kc);
      per[i].liquid.emissive.lerp(scratch.color, kc);
      per[i].liquid.roughness = D(per[i].liquid.roughness, f.id === "bliss" ? 0.62 : 0.28, 8, dt);

      const bottom = inst.pos.y - (inst.s * BOTTLE_HEIGHT) / 2;
      sh.position.set(inst.pos.x, bottom + 0.005, inst.pos.z);
      sh.scale.set(inst.s * 1.9, inst.s * 0.75, 1);
      (sh.material as THREE.MeshBasicMaterial).opacity = inst.ground;
      sh.visible = g.visible && inst.ground > 0.01;
    }

    /* ---------------- carton ---------------- */
    const bx = boxRef.current;
    if (bx) {
      bx.position.copy(boxPos);
      bx.quaternion.copy(bs.q);
      bx.scale.setScalar(Math.max(boxScale, 0.0001));
      bx.visible = bs.k > 0.01;
      if (lid.current) lid.current.rotation.x = -1.92 * bs.lid;
    }
  });

  const { w, l, h, t, slot } = BOX;
  const wallMats = (front: THREE.Material) => [
    carton.outer, carton.outer, carton.edge, carton.outer, front, carton.inner,
  ];

  return (
    <>
      {Array.from({ length: N }, (_, i) => (
        <group key={i}>
          <group ref={(el) => void (groups.current[i] = el)}>
            <group ref={(el) => void (spinners.current[i] = el)}>
              <mesh geometry={geo.liquid} material={per[i].liquid} renderOrder={1} />
              <mesh geometry={geo.shell} material={shared.rim} renderOrder={2} />
              <mesh geometry={geo.shell} material={shared.shell} renderOrder={3} />
              <mesh geometry={geo.label} material={per[i].label} renderOrder={4} />
              <mesh geometry={geo.cap} material={shared.cap} />
              <mesh geometry={geo.ring} material={shared.cap} />
            </group>
          </group>
          <mesh
            ref={(el) => void (shadows.current[i] = el)}
            rotation-x={-Math.PI / 2}
            material={per[i].shadow}
            renderOrder={0}
          >
            <planeGeometry args={[1, 1]} />
          </mesh>
        </group>
      ))}

      {/* kraft carton */}
      <group ref={boxRef} visible={false}>
        <mesh position={[0, t / 2, 0]} material={carton.inner}>
          <boxGeometry args={[w, t, l]} />
        </mesh>
        <mesh position={[0, h / 2, l / 2]} material={wallMats(carton.face)}>
          <boxGeometry args={[w, h, t]} />
        </mesh>
        <mesh position={[0, h / 2, -l / 2]} material={[carton.outer, carton.outer, carton.edge, carton.outer, carton.inner, carton.outer]}>
          <boxGeometry args={[w, h, t]} />
        </mesh>
        {[-1, 1].map((sx) => (
          <mesh
            key={sx}
            position={[(sx * w) / 2, h / 2, 0]}
            material={[
              sx > 0 ? carton.outer : carton.inner,
              sx > 0 ? carton.inner : carton.outer,
              carton.edge,
              carton.outer,
              carton.outer,
              carton.outer,
            ]}
          >
            <boxGeometry args={[t, h, l + t]} />
          </mesh>
        ))}
        {/* divider lines between the bottles */}
        {[-1.5, -0.5, 0.5, 1.5].map((c) => (
          <mesh key={c} position={[c * slot, h * 0.42, 0]} material={carton.edge}>
            <boxGeometry args={[0.03, h * 0.84, l - t]} />
          </mesh>
        ))}
        {/* lid hinges at the back edge: open behind the bottles, closes flat over them */}
        <group ref={lid} position={[0, h, -l / 2]}>
          <mesh position={[0, 0, l / 2]} material={[carton.outer, carton.outer, carton.lidFace, carton.lidFace, carton.edge, carton.edge]}>
            <boxGeometry args={[w + t, 0.04, l + t]} />
          </mesh>
        </group>
      </group>
    </>
  );
}
