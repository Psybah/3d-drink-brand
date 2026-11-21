"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import { COMBOS, FLAVOURS, FLAVOUR_BY_ID, type FlavourId } from "@/lib/flavours";
import { clamp01, dwell, easeInOutCubic, easeOutExpo, lerp, scene } from "@/lib/scene";
import { useUI } from "@/lib/store";
import type { Assets } from "@/lib/assets";
import { BOTTLE_HEIGHT, makeBottleGeometries } from "./bottleGeometry";

const N = 5;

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
}

const T = (): Target => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, ground: 0, flavour: "red", k: 7 });

function mix(a: Target, b: Target, t: number, out: Target) {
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
  return out;
}

const wrap = (v: number, n: number) => {
  const h = n / 2;
  return ((((v + h) % n) + n) % n) - h;
};

/** Box layout constants (bottle units). */
const BOX = { slot: 1.12, w: 5 * 1.12 + 0.16, d: 1.34, h: 1.2, tilt: 0.28 };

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

export default function Bottles({ assets }: { assets: Assets }) {
  const geo = useMemo(() => makeBottleGeometries(), []);
  const { camera } = useThree();

  const white = useMemo(() => {
    const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    t.needsUpdate = true;
    return t;
  }, []);

  const shared = useMemo(() => {
    const shell = new THREE.MeshPhysicalMaterial({
      color: "#000000",
      roughness: 0.05,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      envMapIntensity: 3.2,
      normalMap: assets.droplets,
      normalScale: new THREE.Vector2(0.22, 0.22),
      transparent: true,
      // additive reflections that never touch destination alpha, so the
      // transparent canvas composites them as pure light over the page
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
      depthWrite: false,
    });
    const frost = new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      roughness: 0.3,
      transparent: true,
      opacity: 0.045,
      depthWrite: false,
    });
    const cap = new THREE.MeshPhysicalMaterial({
      color: "#121014",
      roughness: 0.38,
      clearcoat: 0.6,
      clearcoatRoughness: 0.3,
    });
    const shadow = new THREE.MeshBasicMaterial({
      map: assets.shadow,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    });
    return { shell, frost, cap, shadow };
  }, [assets]);

  const per = useMemo(
    () =>
      Array.from({ length: N }, (_, i) => {
        const f = FLAVOURS[Math.min(i, 3)];
        const liquid = new THREE.MeshPhysicalMaterial({
          color: f.liquid,
          roughness: f.id === "bliss" ? 0.7 : 0.32,
          clearcoat: 0.5,
          clearcoatRoughness: 0.2,
          sheen: 0.3,
          sheenColor: new THREE.Color(f.bg),
          map: f.id === "bliss" ? assets.speckle : white,
          emissive: new THREE.Color(f.liquid),
          emissiveIntensity: 0.16,
        });
        const label = new THREE.MeshStandardMaterial({
          map: assets.labels[f.id],
          transparent: true,
          alphaTest: 0.04,
          roughness: 0.5,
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
  const flapB = useRef<THREE.Group>(null);

  // drop animation state for the box stage
  const drop = useRef({ v: [0, 0, 0, 0, 0], step: -1 });
  const flav = useRef({ prev: 0, vel: 0 });
  const box = useRef({ y: -20, flap: 0 });

  const scratch = useMemo(
    () => ({ a: T(), b: T(), out: T(), v: new THREE.Vector3(), color: new THREE.Color() }),
    [],
  );

  const boxMats = useMemo(() => {
    const outer = new THREE.MeshPhysicalMaterial({ color: "#f3e9da", roughness: 0.85, sheen: 0.3 });
    const inner = new THREE.MeshPhysicalMaterial({ color: "#dcc9ae", roughness: 0.9 });
    const face = new THREE.MeshPhysicalMaterial({ map: assets.boxFace, roughness: 0.8 });
    const accent = new THREE.MeshPhysicalMaterial({ color: "#5D2570", roughness: 0.6 });
    return { outer, inner, face, accent };
  }, [assets]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const time = state.clock.elapsedTime;
    const vp = state.viewport.getCurrentViewport(camera, [0, 0, 0]);
    const vw = vp.width;
    const vh = vp.height;
    const portrait = vw / vh < 0.85;
    const unit = vh / BOTTLE_HEIGHT; // scale at which a bottle fills the screen height
    const ui = useUI.getState();
    const px = scene.pointer.x;
    const py = scene.pointer.y;

    // smoothed velocity of the flavour carousel (for sway)
    const fe = dwell(scene.flav);
    const fv = (fe - flav.current.prev) / Math.max(dt, 1e-4);
    flav.current.prev = fe;
    flav.current.vel = THREE.MathUtils.damp(flav.current.vel, fv, 5, dt);

    // combo step + drop timeline
    const step = scene.combo < 0.34 ? 0 : scene.combo < 0.67 ? 1 : 2;
    if (step !== drop.current.step) {
      const d = drop.current;
      gsap.killTweensOf(d.v);
      if (step === 2) {
        d.v.fill(0);
        gsap.to(d.v, {
          0: 1,
          1: 1,
          2: 1,
          3: 1,
          4: 1,
          duration: 1.05,
          ease: "bounce.out",
          delay: 0.45,
          stagger: 0.11,
        } as gsap.TweenVars);
      } else {
        d.v.fill(0);
      }
      d.step = step;
    }

    /* ---------------- layouts ---------------- */

    const hero = (i: number, o: Target) => {
      if (i > 3) return hidden(i, o);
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
      return o;
    };

    const flavL = (i: number, f: number, o: Target) => {
      if (i > 3) return hidden(i, o);
      const s = portrait ? Math.min(0.5 * unit, vw * 0.44) : Math.min(0.68 * unit, vw * 0.3);
      const d = i - f;
      const spacing = vw * 0.78;
      o.x = d * spacing + px * 0.1;
      o.y = (portrait ? 0.1 : -0.01) * vh + Math.sin(time * 0.8 + i) * 0.04 * s;
      o.z = -Math.abs(d) * 2.4;
      o.ry = -d * 1.7 + px * 0.3 + Math.sin(time * 0.5) * 0.08;
      o.rz = THREE.MathUtils.clamp(-flav.current.vel * 0.22, -0.45, 0.45) - d * 0.22;
      o.rx = -py * 0.08;
      o.s = s;
      o.ground = 0;
      o.flavour = FLAVOURS[i].id;
      o.k = 8;
      return o;
    };

    const shopL = (i: number, o: Target) => {
      if (i > 3) return hidden(i, o);
      const sel = scene.shopIndex;
      const d = wrap(i - sel, 4);
      const ang = d * (Math.PI / 2);
      const p = clamp01(1 - Math.abs(d));
      const base = Math.min(0.5 * unit, vw * (portrait ? 0.3 : 0.22));
      const back = clamp01(Math.abs(d) - 1);
      const s = base * (0.6 + 0.4 * p) * (1 - back * 0.35);
      const floor = (portrait ? -0.12 : -0.2) * vh;
      const rx = Math.min(vw * (portrait ? 0.36 : 0.3), 4.6);
      o.x = Math.sin(ang) * rx;
      o.z = (Math.cos(ang) - 1) * 2.6 + p * 0.9;
      o.y = floor + (s * BOTTLE_HEIGHT) / 2 + p * 0.08 + Math.sin(time * 1.1 + i) * 0.02 * p;
      o.ry = -ang * 0.35 + p * (Math.sin(time * 0.6) * 0.45 + px * 0.25);
      o.rz = 0;
      o.rx = -py * 0.04 * p;
      o.s = s;
      o.ground = (1 - back) * (0.35 + p * 0.35);
      o.flavour = FLAVOURS[i].id;
      o.k = 6;
      return o;
    };

    const comboOffsetX = portrait ? 0 : vw * 0.15;
    const comboOffsetY = portrait ? vh * 0.1 : 0;

    const comboL = (i: number, o: Target, st: number) => {
      const floor = (portrait ? -0.06 : -0.25) * vh + comboOffsetY;
      const base = Math.min(0.5 * unit, vw * (portrait ? 0.24 : 0.14));
      o.rx = 0;
      o.rz = 0;
      o.ground = 0.5;
      o.k = 6;
      if (st === 0 || st === 1) {
        const n = st === 0 ? 2 : 3;
        if (i >= n) return hidden(i, o);
        const sel = st === 0 ? ui.duo : ui.trio;
        const c = i - (n - 1) / 2;
        const s = base * (st === 0 ? 1.08 : 1);
        o.x = comboOffsetX + c * 1.22 * s;
        o.z = st === 1 && c === 0 ? 0.5 : 0;
        o.y = floor + (s * BOTTLE_HEIGHT) / 2 + Math.sin(time + i) * 0.02;
        o.ry = -c * 0.38 + px * 0.2;
        o.rz = -c * 0.05;
        o.s = s;
        o.flavour = sel[i] ?? "red";
        return o;
      }
      // box stage
      const sb = Math.min(base * 0.78, (vw * (portrait ? 0.86 : 0.4)) / BOX.w);
      const local = scratch.v.set(
        (i - 2) * BOX.slot,
        0.04 + BOTTLE_HEIGHT / 2 + (1 - drop.current.v[i]) * BOTTLE_HEIGHT * 1.5,
        0,
      );
      local.multiplyScalar(sb).applyAxisAngle(new THREE.Vector3(1, 0, 0), BOX.tilt);
      o.x = comboOffsetX + local.x;
      o.y = floor + local.y;
      o.z = local.z;
      o.rx = BOX.tilt;
      o.ry = 0;
      o.s = sb;
      o.ground = 0;
      o.k = 16;
      o.flavour = COMBOS[2].fixed![i];
      return o;
    };

    const hidden = (i: number, o: Target) => {
      o.x = (i - 2) * 1.2;
      o.y = -vh * 1.4;
      o.z = 0;
      o.rx = o.ry = o.rz = 0;
      o.ground = 0;
      o.k = 6;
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
      // keep defaults so hidden() has sensible scale
      a.s = b.s = inst.s || 1;
      a.flavour = b.flavour = inst.flavour;

      let tgt: Target;
      if (scene.outro > 0) {
        comboL(i, a, 2);
        tgt = a;
        tgt.y += easeInOutCubic(scene.outro) * vh * 1.4;
      } else if (scene.shopOut >= 1) {
        tgt = comboL(i, a, step);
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

      // flavour swap (spin + label change mid-turn)
      if (inst.swap < 0 && tgt.flavour !== inst.flavour) {
        inst.swap = 0;
        inst.swapTo = tgt.flavour;
      }
      let swapSpin = 0;
      let swapPulse = 0;
      if (inst.swap >= 0) {
        inst.swap = Math.min(1, inst.swap + dt / 0.75);
        const e = easeInOutCubic(inst.swap);
        swapSpin = e * Math.PI * 2;
        swapPulse = Math.sin(inst.swap * Math.PI) * 0.1;
        if (inst.swap >= 0.5 && inst.flavour !== inst.swapTo) {
          inst.flavour = inst.swapTo;
          const f = FLAVOUR_BY_ID[inst.flavour];
          per[i].label.map = assets.labels[f.id];
          per[i].liquid.map = f.id === "bliss" ? assets.speckle : white;
          per[i].liquid.sheenColor.set(f.bg);
        }
        if (inst.swap >= 1) inst.swap = -1;
      }

      // damp towards target (frame-rate independent)
      const k = tgt.k;
      const D = THREE.MathUtils.damp;
      inst.pos.set(D(inst.pos.x, tgt.x, k, dt), D(inst.pos.y, tgt.y, k, dt), D(inst.pos.z, tgt.z, k, dt));
      inst.rot.set(D(inst.rot.x, tgt.rx, k, dt), D(inst.rot.y, tgt.ry, k, dt), D(inst.rot.z, tgt.rz, k, dt));
      inst.s = D(inst.s, tgt.s, k, dt);
      inst.ground = D(inst.ground, tgt.ground, 6, dt);

      // motion-driven sway: bottles lean against their own velocity like a pendulum
      const vx = (inst.pos.x - inst.prevX) / Math.max(dt, 1e-4);
      const vy = (inst.pos.y - inst.prevY) / Math.max(dt, 1e-4);
      inst.prevX = inst.pos.x;
      inst.prevY = inst.pos.y;
      inst.vx = D(inst.vx, vx, 6, dt);
      inst.vy = D(inst.vy, vy, 6, dt);
      const swayZ = THREE.MathUtils.clamp(-inst.vx * 0.035, -0.35, 0.35);
      const swayX = THREE.MathUtils.clamp(inst.vy * 0.012, -0.2, 0.2);

      g.position.copy(inst.pos);
      g.rotation.set(inst.rot.x + swayX, inst.rot.y, inst.rot.z + swayZ);
      g.scale.setScalar(inst.s * (1 - swapPulse));
      spin.rotation.y = swapSpin;
      g.visible = inst.pos.y + (inst.s * BOTTLE_HEIGHT) / 2 > -vh * 0.62 && inst.pos.y < vh * 1.2;

      // liquid colour / roughness
      const f = FLAVOUR_BY_ID[inst.flavour];
      scratch.color.set(f.liquid);
      per[i].liquid.color.lerp(scratch.color, 1 - Math.exp(-8 * dt));
      per[i].liquid.emissive.lerp(scratch.color, 1 - Math.exp(-8 * dt));
      per[i].liquid.roughness = D(per[i].liquid.roughness, f.id === "bliss" ? 0.7 : 0.32, 8, dt);

      // contact shadow on the "floor"
      const bottom = inst.pos.y - (inst.s * BOTTLE_HEIGHT) / 2;
      sh.position.set(inst.pos.x, bottom + 0.005, inst.pos.z);
      sh.scale.set(inst.s * 1.9, inst.s * 0.75, 1);
      (sh.material as THREE.MeshBasicMaterial).opacity = inst.ground;
      sh.visible = g.visible && inst.ground > 0.01;
    }

    /* ---------------- box ---------------- */
    const bx = boxRef.current;
    if (bx) {
      const base = Math.min(0.5 * unit, vw * (portrait ? 0.24 : 0.14));
      const sb = Math.min(base * 0.78, (vw * (portrait ? 0.86 : 0.4)) / BOX.w);
      const floor = (portrait ? -0.06 : -0.25) * vh + comboOffsetY;
      const inBox = scene.shopOut >= 1 && step === 2;
      let ty = inBox || scene.outro > 0 ? floor : -vh * 1.3;
      if (scene.outro > 0) ty += easeInOutCubic(scene.outro) * vh * 1.4;
      box.current.y = THREE.MathUtils.damp(box.current.y, ty, inBox ? 5 : 7, dt);
      box.current.flap = THREE.MathUtils.damp(box.current.flap, inBox ? 1 : 0, 3, dt);
      bx.position.set(comboOffsetX, box.current.y, 0);
      bx.rotation.set(BOX.tilt, Math.sin(time * 0.5) * 0.02, 0);
      bx.scale.setScalar(sb);
      bx.visible = box.current.y > -vh * 1.2;
      if (flapB.current) flapB.current.rotation.x = lerp(0, -2.35, box.current.flap);
    }
  });

  return (
    <>
      {Array.from({ length: N }, (_, i) => (
        <group key={i}>
          <group ref={(el) => void (groups.current[i] = el)}>
            <group ref={(el) => void (spinners.current[i] = el)}>
              <mesh geometry={geo.liquid} material={per[i].liquid} renderOrder={1} />
              <mesh geometry={geo.shell} material={shared.frost} renderOrder={2} />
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

      {/* signature box */}
      <group ref={boxRef} visible={false}>
        {/* floor */}
        <mesh position={[0, -0.03, 0]} material={boxMats.inner}>
          <boxGeometry args={[BOX.w, 0.06, BOX.d]} />
        </mesh>
        {/* front wall with logo face */}
        <mesh
          position={[0, BOX.h / 2, BOX.d / 2]}
          material={[boxMats.outer, boxMats.outer, boxMats.accent, boxMats.outer, boxMats.face, boxMats.inner]}
        >
          <boxGeometry args={[BOX.w, BOX.h, 0.06]} />
        </mesh>
        <mesh position={[0, BOX.h / 2, -BOX.d / 2]} material={[boxMats.outer, boxMats.outer, boxMats.accent, boxMats.outer, boxMats.inner, boxMats.outer]}>
          <boxGeometry args={[BOX.w, BOX.h, 0.06]} />
        </mesh>
        {[-1, 1].map((sx) => (
          <mesh key={sx} position={[(sx * BOX.w) / 2, BOX.h / 2, 0]} material={[boxMats.outer, boxMats.inner, boxMats.accent, boxMats.outer, boxMats.outer, boxMats.outer]}>
            <boxGeometry args={[0.06, BOX.h, BOX.d + 0.06]} />
          </mesh>
        ))}
        {/* dividers */}
        {[-1.5, -0.5, 0.5, 1.5].map((c) => (
          <mesh key={c} position={[c * BOX.slot, BOX.h * 0.32, 0]} material={boxMats.inner}>
            <boxGeometry args={[0.025, BOX.h * 0.64, BOX.d - 0.04]} />
          </mesh>
        ))}
        {/* back flap hinges open behind the bottles */}
        <group ref={flapB} position={[0, BOX.h, -BOX.d / 2]}>
          <mesh position={[0, 0, BOX.d / 2 - 0.02]} material={boxMats.accent}>
            <boxGeometry args={[BOX.w, 0.03, BOX.d * 0.96]} />
          </mesh>
        </group>
      </group>
    </>
  );
}
