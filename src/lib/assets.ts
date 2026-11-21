"use client";

import * as THREE from "three";
import { FLAVOURS, type FlavourId } from "./flavours";
import {
  loadImage,
  paintCarton,
  paintKraft,
  paintLabel,
  paintShadow,
  paintSpeckle,
} from "./painters";

export interface Assets {
  labels: Record<FlavourId, THREE.CanvasTexture>;
  shadow: THREE.CanvasTexture;
  speckle: THREE.CanvasTexture;
  kraft: THREE.CanvasTexture;
  cartonFace: THREE.CanvasTexture;
  cartonLid: THREE.CanvasTexture;
}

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
    const total = 4 + FLAVOURS.length;
    let done = 0;
    const step = async () => {
      done++;
      onProgress?.(done / total);
      await tick();
    };

    // read the concrete next/font families (custom props holding var() can't be used by canvas)
    const display = `Gooper, ${cssFont("--font-cooper", "Georgia")}, serif`;
    const sans = `${cssFont("--font-outfit", "system-ui")}, sans-serif`;
    try {
      await Promise.all([
        document.fonts.load(`900 64px ${display}`),
        document.fonts.load(`italic 900 56px ${display}`),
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

    const kraftCanvas = paintKraft();
    const kraft = color(kraftCanvas);
    const cartonFace = color(paintCarton(kraftCanvas, logo, 1024, 160, 0.62));
    const cartonLid = color(paintCarton(kraftCanvas, logo, 1024, 580, 0.42));
    await step();

    const shadow = new THREE.CanvasTexture(paintShadow());
    const speckle = color(paintSpeckle());
    speckle.wrapS = speckle.wrapT = THREE.RepeatWrapping;
    speckle.repeat.set(3, 4);
    await step();

    current = { labels, shadow, speckle, kraft, cartonFace, cartonLid };
    return current;
  })();
  return cache;
}
