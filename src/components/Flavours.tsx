"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { FLAVOURS, naira } from "@/lib/flavours";
import { dwell, scene, smoothstep } from "@/lib/scene";
import { AddToCart } from "./ui";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function Flavours() {
  const root = useRef<HTMLElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const words = gsap.utils.toArray<HTMLElement>(".flv__word", wordsRef.current);
      const infos = gsap.utils.toArray<HTMLElement>(".flv__info", root.current);
      const buys = gsap.utils.toArray<HTMLElement>(".flv__buy", root.current);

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
      };
      gsap.ticker.add(fadeWords);
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: () => `+=${window.innerHeight * 3.4}`,
        pin: true,
        anticipatePin: 1,
        onUpdate: (s) => {
          const p = gsap.utils.clamp(0, 1, (s.progress - 0.04) / 0.92);
          scene.flav = p * 3;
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
        <span key={f.id} className="flv__word display">
          {f.word}
        </span>
      ))}
    </div>
    <section className="flavours" id="flavours" ref={root} aria-label="Flavours">
      {FLAVOURS.map((f) => (
        <div key={f.id} className="flv__info" style={{ color: f.deep }}>
          <h3 className="display">{f.name}</h3>
          <p>{f.description}</p>
        </div>
      ))}
      {FLAVOURS.map((f) => (
        <div key={f.id} className="flv__buy" style={{ color: f.deep, ["--deep" as string]: f.deep }}>
          <span className="price">{naira(f.price)}</span>
          <AddToCart flavour={f.id} />
        </div>
      ))}
    </section>
    </>
  );
}
