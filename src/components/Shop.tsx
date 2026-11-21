"use client";

import { useCallback, useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowLeftIcon, ArrowRightIcon } from "@phosphor-icons/react";
import { FLAVOURS, naira } from "@/lib/flavours";
import { scene } from "@/lib/scene";
import { useUI } from "@/lib/store";
import { AddToCart } from "./ui";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function Shop() {
  const root = useRef<HTMLElement>(null);
  const name = useRef<HTMLDivElement>(null);
  const sel = useUI((s) => s.shopIndex);
  const setSel = useUI((s) => s.setShopIndex);
  const dir = useRef(0);
  const f = FLAVOURS[sel];

  useGSAP(
    () => {
      ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "top top",
        onUpdate: (s) => (scene.shopIn = s.progress),
      });
      // hold the lineup on screen for a while so it can't be scrolled past
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: () => `+=${window.innerHeight * 0.9}`,
        pin: true,
        anticipatePin: 1,
      });
    },
    { scope: root },
  );

  /** rotate the 3D ring along the shortest path */
  const go = useCallback(
    (stepBy: number | null, to?: number) => {
      const cur = useUI.getState().shopIndex;
      const next = to ?? (((cur + (stepBy ?? 0)) % 4) + 4) % 4;
      if (next === cur) return;
      let delta = next - cur;
      if (delta > 2) delta -= 4;
      if (delta < -2) delta += 4;
      const base = Math.round(scene.shopIndex);
      gsap.to(scene, { shopIndex: base + delta, duration: 1.1, ease: "expo.out", overwrite: true });
      dir.current = delta;
      setSel(next);
    },
    [setSel],
  );

  // roll the new name in once React has rendered it
  useEffect(() => {
    if (!dir.current || !name.current) return;
    const d = dir.current;
    gsap.fromTo(
      name.current.querySelectorAll(".char"),
      { yPercent: d > 0 ? 110 : -110, rotate: d > 0 ? 8 : -8 },
      { yPercent: 0, rotate: 0, duration: 0.9, ease: "expo.out", stagger: 0.018 },
    );
    gsap.fromTo(".shop__sub, .shop__row", { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.7, ease: "expo.out", stagger: 0.05 });
  }, [sel]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (scene.shopIn < 0.8 || scene.shopOut > 0.3) return;
      if (useUI.getState().cartOpen || useUI.getState().menuOpen) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const start = useRef<number | null>(null);

  return (
    <section
      className="shop"
      id="shop"
      ref={root}
      aria-label="Shop"
      style={{ ["--shop-deep" as string]: f.deep }}
    >
      <h2 className="shop__head display ui">
        Choose your <em>pour</em>
      </h2>

      <div
        className="shop__stage"
        onPointerDown={(e) => (start.current = e.clientX)}
        onPointerUp={(e) => {
          if (start.current === null) return;
          const dx = e.clientX - start.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          start.current = null;
        }}
      >
        <button className="shop__zone shop__zone--l" aria-label="Previous flavour" onClick={() => go(-1)} />
        <button className="shop__zone shop__zone--r" aria-label="Next flavour" onClick={() => go(1)} />
      </div>

      <button className="shop__arrow shop__arrow--l" onClick={() => go(-1)} aria-label="Previous flavour">
        <ArrowLeftIcon size={20} />
      </button>
      <button className="shop__arrow shop__arrow--r" onClick={() => go(1)} aria-label="Next flavour">
        <ArrowRightIcon size={20} />
      </button>

      <div className="shop__info ui">
        <div className="shop__name display" ref={name} aria-live="polite">
          {f.name.split("").map((c, i) => (
            <span key={`${sel}-${i}`} className="char">
              {c === " " ? " " : c}
            </span>
          ))}
        </div>
        <p className="shop__sub">{f.ingredients.join(" & ")}</p>
        <div className="shop__row" style={{ ["--deep" as string]: f.deep }}>
          <span className="price">{naira(f.price)}</span>
          <AddToCart flavour={f.id} />
        </div>
      </div>
    </section>
  );
}
