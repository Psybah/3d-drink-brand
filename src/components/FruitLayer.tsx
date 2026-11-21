"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { FRUIT_SETS } from "@/lib/fruit";
import { clamp01, dwell, scene, smoothstep } from "@/lib/scene";

/** Photographic fruit slices floating around the showcase bottle. */
export default function FruitLayer() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const els = Array.from(root.current?.querySelectorAll<HTMLImageElement>("img") ?? []);
    const tick = (time: number) => {
      const fe = dwell(scene.flav);
      const show = smoothstep(0.45, 1, scene.hero) * (1 - smoothstep(0, 0.45, scene.shopIn));
      if (root.current) root.current.style.visibility = show < 0.005 ? "hidden" : "visible";
      els.forEach((el, k) => {
        const g = +el.dataset.g!;
        const i = +el.dataset.i!;
        const d = g - fe;
        const vis = clamp01(1 - Math.abs(d) * 1.8) * show;
        const bob = Math.sin(time * 0.8 + k * 1.3) * 0.9; // vh
        const sway = Math.sin(time * 0.5 + k) * 4; // deg
        const rot = +el.dataset.r! + sway + d * 30;
        const flip = el.dataset.f === "1" ? -1 : 1;
        // incoming slices rise from below, outgoing drift up and away
        const y = -d * (i < 2 ? 14 : 8) + bob;
        const s = 0.8 + 0.2 * vis;
        el.style.opacity = String(vis);
        el.style.transform = `translate(-50%,-50%) translate3d(0,${y}vh,0) rotate(${rot}deg) scale(${s * flip},${s})`;
      });
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  return (
    <div className="fruit-layer" ref={root} aria-hidden>
      {FRUIT_SETS.map((set, g) =>
        set.map((p, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`${g}-${i}`}
            src={p.src}
            alt=""
            draggable={false}
            data-g={g}
            data-i={i}
            data-r={p.rot}
            data-f={p.flip ? 1 : 0}
            className={p.small ? "is-small" : ""}
            style={{ left: `${p.x}vw`, top: `${p.y}vh`, width: `calc(${p.w}vw * var(--fruit-scale))`, opacity: 0 }}
          />
        )),
      )}
    </div>
  );
}
