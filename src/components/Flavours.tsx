"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { FLAVOURS, LAST_FLAVOUR } from "@/lib/flavours";
import { dwell, scene, smoothstep } from "@/lib/scene";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function Flavours() {
  const root = useRef<HTMLElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const words = gsap.utils.toArray<HTMLElement>(".flv__word", wordsRef.current);
      const infos = gsap.utils.toArray<HTMLElement>(".flv__name", root.current);
      const buys = gsap.utils.toArray<HTMLElement>(".flv__desc", root.current);

      const render = (f: number) => {
        const fe = dwell(f);
        FLAVOURS.forEach((_, i) => {
          const d = i - fe;
          const a = Math.max(0, 1 - Math.abs(d) * 1.9);
          const blur = Math.min(Math.abs(d) * 18, 18);
          const w = words[i];
          // giant word: crossfades through a blur while sliding (horizontal parallax)
          w.style.opacity = String(a * 0.95);
          w.style.filter = `blur(${blur}px)`;
          w.style.transform = `translate(-50%,-50%) translate3d(${d * 26}vw,0,0)`;
          for (const el of [infos[i], buys[i]]) {
            el.style.opacity = String(a);
            el.style.filter = `blur(${blur * 0.5}px)`;
            el.style.transform = `translate3d(0,${d * 24}px,0)`;
            el.style.visibility = a < 0.02 ? "hidden" : "visible";
            el.style.pointerEvents = a > 0.6 ? "auto" : "none";
          }
        });
      };

      render(0);
      // the word layer lives behind the 3D canvas; fade it with the section
      const fadeWords = () => {
        const el = wordsRef.current;
        if (!el) return;
        const o = smoothstep(0.55, 1, scene.hero) * (1 - smoothstep(0, 0.35, scene.shopIn));
        el.style.opacity = String(o);
        el.style.visibility = o < 0.01 ? "hidden" : "visible";
        // the name/description fade out before the shop copy scrolls in (no overlap)
        const t = 1 - smoothstep(0, 0.22, scene.shopIn);
        if (root.current) {
          root.current.style.opacity = String(t);
          root.current.style.visibility = t < 0.01 ? "hidden" : "visible";
        }
      };
      gsap.ticker.add(fadeWords);
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        // ~1.13 screens of scroll per flavour change
        end: () => `+=${window.innerHeight * 1.13 * LAST_FLAVOUR}`,
        pin: true,
        anticipatePin: 1,
        onUpdate: (s) => {
          const p = gsap.utils.clamp(0, 1, (s.progress - 0.04) / 0.92);
          scene.flav = p * LAST_FLAVOUR;
          render(scene.flav);
        },
      });
      return () => gsap.ticker.remove(fadeWords);
    },
    { scope: root },
  );

  return (
    <>
    <div className="flv__words" ref={wordsRef} aria-hidden>
      {FLAVOURS.map((f) => (
        <span key={f.id} className="flv__word display display--heavy">
          {f.word}
        </span>
      ))}
    </div>
    <section className="flavours" id="flavours" ref={root} aria-label="Flavours">
      {/* showcase only: name on the left, a short line on the right */}
      {FLAVOURS.map((f) => (
        <h3 key={f.id} className="flv__name display" style={{ color: f.deep }}>
          {f.name}
        </h3>
      ))}
      {FLAVOURS.map((f) => (
        <p key={f.id} className="flv__desc" style={{ color: f.deep }}>
          {f.description}
        </p>
      ))}
    </section>
    </>
  );
}
