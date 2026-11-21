"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { FLAVOURS, naira } from "@/lib/flavours";
import { dwell, scene } from "@/lib/scene";
import { AddToCart } from "./ui";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function Flavours() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const words = gsap.utils.toArray<HTMLElement>(".flv__word", root.current);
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
    },
    { scope: root },
  );

  return (
    <section className="flavours" id="flavours" ref={root} aria-label="Flavours">
      {FLAVOURS.map((f) => (
        <span key={f.id} className="flv__word display" aria-hidden>
          {f.word}
        </span>
      ))}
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
  );
}
