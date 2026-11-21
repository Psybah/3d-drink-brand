"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowLeftIcon, ArrowRightIcon, MinusIcon, PlusIcon } from "@phosphor-icons/react";
import { FLAVOURS, naira } from "@/lib/flavours";
import { scene } from "@/lib/scene";
import { useUI } from "@/lib/store";
import { addFlavour } from "@/lib/cart-actions";
import { Roll } from "./ui";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function Shop() {
  const root = useRef<HTMLElement>(null);
  const name = useRef<HTMLDivElement>(null);
  const sel = useUI((s) => s.shopIndex);
  const setSel = useUI((s) => s.setShopIndex);
  const [qty, setQty] = useState(1);
  const f = FLAVOURS[sel];

  useGSAP(
    () => {
      ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "top top",
        onUpdate: (s) => (scene.shopIn = s.progress),
      });
      ScrollTrigger.create({
        trigger: root.current,
        start: "bottom bottom",
        end: "bottom top",
        onUpdate: (s) => (scene.shopOut = s.progress),
      });
      gsap.from(".shop__head > *", {
        yPercent: 60,
        opacity: 0,
        duration: 1.2,
        ease: "expo.out",
        stagger: 0.08,
        scrollTrigger: { trigger: root.current, start: "top 55%" },
      });
    },
    { scope: root },
  );

  const dir = useRef(0);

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
      setQty(1);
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
  }, [sel]);

  // keyboard when the shop is on screen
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

  // swipe
  const start = useRef<number | null>(null);

  return (
    <section
      className="shop"
      id="shop"
      ref={root}
      aria-label="Shop"
      style={{ ["--shop-bg" as string]: f.bg, ["--shop-deep" as string]: f.deep }}
    >
      <div className="shop__head ui">
        <p className="eyebrow">The lineup · 0{sel + 1}/04</p>
        <h2 className="display">
          Choose your <em>pour</em>
        </h2>
      </div>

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
        <button className="shop__zone shop__zone--l" aria-label="Previous flavour" onClick={() => go(-1)} data-cursor />
        <button className="shop__zone shop__zone--r" aria-label="Next flavour" onClick={() => go(1)} data-cursor />
      </div>

      <button className="shop__arrow shop__arrow--l" onClick={() => go(-1)} aria-label="Previous flavour">
        <ArrowLeftIcon size={22} weight="bold" />
      </button>
      <button className="shop__arrow shop__arrow--r" onClick={() => go(1)} aria-label="Next flavour">
        <ArrowRightIcon size={22} weight="bold" />
      </button>

      <div className="shop__swatches ui">
        <p className="eyebrow">Flavour</p>
        <div className="swatches" role="group" aria-label="Flavours">
          {FLAVOURS.map((x, i) => (
            <button
              key={x.id}
              className="swatch"
              style={{ ["--c" as string]: x.liquid }}
              aria-pressed={i === sel}
              aria-label={x.name}
              onClick={() => go(null, i)}
            />
          ))}
        </div>
      </div>

      <div className="shop__info ui">
        <div className="shop__name display" ref={name} aria-live="polite">
          {f.name.split("").map((c, i) => (
            <span key={`${sel}-${i}`} className="char">
              {c === " " ? " " : c}
            </span>
          ))}
        </div>
        <p className="shop__sub">
          {f.ingredients.join(" + ")} · {f.kind}
        </p>
        <div className="shop__row">
          <span className="price">{naira(f.price * qty)}</span>
          <div className="qty">
            <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">
              <MinusIcon size={14} weight="bold" />
            </button>
            <span>{qty}</span>
            <button onClick={() => setQty((q) => Math.min(24, q + 1))} aria-label="Increase quantity">
              <PlusIcon size={14} weight="bold" />
            </button>
          </div>
          <button className="btn" onClick={() => addFlavour(f, qty)}>
            <PlusIcon size={16} weight="bold" />
            <Roll>Add to cart</Roll>
          </button>
        </div>
      </div>
    </section>
  );
}
