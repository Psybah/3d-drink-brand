"use client";

import * as THREE from "three";
import { FLAVOURS, type FlavourId, type FruitKind } from "./flavours";
import {
  FRUIT_SIDE,
  loadImage,
  paintCarton,
  paintKraft,
  paintFruit,
  paintLabel,
  paintShadow,
  paintSpeckle,
} from "./painters";

export interface Assets {
  labels: Record<FlavourId, THREE.CanvasTexture>;
  fruit: Record<FruitKind, THREE.CanvasTexture>;
  fruitImg: Record<FruitKind, string>;
  shadow: THREE.CanvasTexture;
  speckle: THREE.CanvasTexture;
  kraft: THREE.CanvasTexture;
  cartonFace: THREE.CanvasTexture;
  cartonLid: THREE.CanvasTexture;
  /** optional GLB fruit models listed in /public/models/manifest.json */
  models: Partial<Record<FruitKind, THREE.Object3D>>;
}

/**
 * Optional real fruit models. Drop `<kind>.glb` files into /public/models and list
 * them in manifest.json, e.g. { "watermelon": "watermelon.glb" }. Each model is
 * centred and normalised to the same [-1, 1] footprint as the procedural slices.
 */
async function loadModels(): Promise<Assets["models"]> {
  const out: Assets["models"] = {};
  try {
    const res = await fetch("/models/manifest.json", { cache: "no-store" });
    if (!res.ok) return out;
    const manifest = (await res.json()) as Partial<Record<FruitKind, string>>;
    const entries = Object.entries(manifest) as [FruitKind, string][];
    if (!entries.length) return out;
    const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
    const loader = new GLTFLoader();
    await Promise.all(
      entries.map(async ([kind, file]) => {
        try {
          const gltf = await loader.loadAsync(`/models/${file}`);
          const obj = gltf.scene;
          const box = new THREE.Box3().setFromObject(obj);
          const size = box.getSize(new THREE.Vector3());
          const centre = box.getCenter(new THREE.Vector3());
          const wrap = new THREE.Group();
          obj.position.sub(centre);
          wrap.add(obj);
          wrap.scale.setScalar(2 / Math.max(size.x, size.y, size.z));
          out[kind] = wrap;
        } catch {
          /* fall back to the procedural slice */
        }
      }),
    );
  } catch {
    /* no manifest */
  }
  return out;
}

const FRUITS: FruitKind[] = [
  "watermelon",
  "beet",
  "carrot",
  "pineapple",
  "tangerine",
  "cucumber",
  "banana",
  "leaf",
];

let cache: Promise<Assets> | null = null;
let current: Assets | null = null;
export const getAssets = () => current;

function cssFont(varName: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return v || fallback;
}

const tick = () => new Promise((r) => requestAnimationFrame(() => r(null)));

export function loadAssets(onProgress?: (p: number) => void): Promise<Assets> {
  if (cache) return cache;
  cache = (async () => {
    const total = 4 + FLAVOURS.length + FRUITS.length;
    let done = 0;
    const step = async () => {
      done++;
      onProgress?.(done / total);
      await tick();
    };

    // read the concrete next/font families (custom props holding var() can't be used by canvas)
    const display = `Gooper, ${cssFont("--font-fraunces", "Georgia")}, serif`;
    const sans = `${cssFont("--font-outfit", "system-ui")}, sans-serif`;
    try {
      await Promise.all([
        document.fonts.load(`500 68px ${display}`),
        document.fonts.load(`italic 400 62px ${display}`),
        document.fonts.load(`600 22px ${sans}`),
      ]);
    } catch {
      /* fonts are best-effort */
    }
    await step();

    const logo = await loadImage("/brand/logo.png");
    await step();

    const color = (c: HTMLCanvasElement) => {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    };

    const labels = {} as Assets["labels"];
    for (const f of FLAVOURS) {
      labels[f.id] = color(paintLabel(f, logo, { display, sans }));
      await step();
    }

    const fruit = {} as Assets["fruit"];
    const fruitImg = {} as Assets["fruitImg"];
    for (const k of FRUITS) {
      const c = paintFruit(k);
      // texture version: fill behind the clipped face with the rind colour
      // so bevels that sample just outside the outline never show black
      const bg = document.createElement("canvas");
      bg.width = c.width;
      bg.height = c.height;
      const bctx = bg.getContext("2d")!;
      bctx.fillStyle = FRUIT_SIDE[k];
      bctx.fillRect(0, 0, bg.width, bg.height);
      bctx.drawImage(c, 0, 0);
      const t = color(bg);
      // extruded cap UVs live in [-1, 1] shape space
      t.repeat.set(0.5, 0.5);
      t.offset.set(0.5, 0.5);
      fruit[k] = t;
      fruitImg[k] = c.toDataURL("image/png");
      await step();
    }

    const kraftCanvas = paintKraft();
    const kraft = color(kraftCanvas);
    const cartonFace = color(paintCarton(kraftCanvas, logo, 1024, 160, 0.62));
    const cartonLid = color(paintCarton(kraftCanvas, logo, 1024, 580, 0.42));
    const models = await loadModels();
    await step();

    const shadow = new THREE.CanvasTexture(paintShadow());
    const speckle = color(paintSpeckle());
    speckle.wrapS = speckle.wrapT = THREE.RepeatWrapping;
    speckle.repeat.set(3, 4);
    await step();

    current = { labels, fruit, fruitImg, shadow, speckle, kraft, cartonFace, cartonLid, models };
    return current;
  })();
  return cache;
}
