"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { loadAssets, type Assets } from "@/lib/assets";
import { scene } from "@/lib/scene";
import { useUI } from "@/lib/store";

function Digit({ value }: { value: number }) {
  return (
    <span className="digit">
      <span className="digit__col" style={{ transform: `translateY(${-value * 10}%)` }}>
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i}>{i}</span>
        ))}
      </span>
    </span>
  );
}

export default function Loader({ onAssets }: { onAssets: (a: Assets) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const logo = useRef<HTMLImageElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [pct, setPct] = useState(0);
  const [gone, setGone] = useState(false);
  const setReady = useUI((s) => s.setReady);

  useEffect(() => {
    let target = 0;
    let shown = 0;
    let raf = 0;
    let finished = false;
    const start = performance.now();
    const MIN = 1700;

    gsap.to(logo.current, { clipPath: "inset(0% 0 0 0)", duration: 1.4, ease: "expo.out", delay: 0.15 });

    loadAssets((p) => (target = p * 0.92)).then((a) => {
      onAssets(a);
      // give the GPU a few frames to compile shaders behind the curtain
      setTimeout(() => (target = 1), 450);
    });

    const finish = () => {
      finished = true;
      const tl = gsap.timeline({ onComplete: () => setGone(true) });
      tl.to(bar.current, { scaleX: 1, duration: 0.6, ease: "expo.inOut" })
        .to(root.current, { clipPath: "inset(0 0 100% 0)", duration: 1.25, ease: "expo.inOut" }, "+=0.1")
        .add(() => setReady(true), "-=0.95")
        .to(scene, { intro: 1, duration: 2.2, ease: "power2.out" }, "-=0.95");
    };

    const loop = () => {
      const t = Math.min(1, (performance.now() - start) / MIN);
      const v = Math.min(target, t);
      shown += (v - shown) * 0.09;
      if (v === 1 && 1 - shown < 0.004) shown = 1;
      setPct(Math.round(shown * 100));
      if (shown >= 1 && !finished) finish();
      else if (!finished) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onAssets, setReady]);

  if (gone) return null;
  const s = String(pct).padStart(3, "0");
  return (
    <div className="loader" ref={root} aria-busy={!gone} aria-label="Loading Pomona">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={logo} className="loader__logo" src="/brand/logo-white.png" alt="Pomona" />
      <div className="loader__meta">
        <p className="eyebrow">Pressing fresh fruit…</p>
        <div className="loader__count" aria-hidden>
          <Digit value={+s[0]} />
          <Digit value={+s[1]} />
          <Digit value={+s[2]} />
        </div>
      </div>
      <div className="loader__bar" ref={bar} />
    </div>
  );
}
