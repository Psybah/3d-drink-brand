"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { scene } from "@/lib/scene";
import { useUI } from "@/lib/store";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const ready = useUI((s) => s.ready);

  // keep the headline to exactly two lines: shrink to fit the widest line
  useEffect(() => {
    const title = root.current?.querySelector<HTMLElement>(".hero__title");
    if (!title) return;
    const fit = () => {
      title.style.fontSize = "";
      const cs = getComputedStyle(title);
      const avail = title.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const widest = Math.max(
        ...Array.from(title.querySelectorAll<HTMLElement>(".mask > span")).map((s) => s.scrollWidth),
      );
      if (widest > avail) title.style.fontSize = `${parseFloat(cs.fontSize) * (avail / widest) * 0.98}px`;
    };
    fit();
    document.fonts?.ready.then(fit);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  useGSAP(
    () => {
      gsap.set(".hero__title .mask > span", { yPercent: 115, rotate: 3 });
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: "bottom top",
        onUpdate: (s) => (scene.hero = s.progress),
      });
      gsap.to(".hero__title", {
        yPercent: -38,
        opacity: 0,
        filter: "blur(10px)",
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
      });
    },
    { scope: root },
  );

  useGSAP(
    () => {
      if (!ready) return;
      gsap.to(".hero__title .mask > span", {
        yPercent: 0,
        rotate: 0,
        duration: 1.5,
        ease: "expo.out",
        stagger: 0.11,
        delay: 0.05,
      });
    },
    { scope: root, dependencies: [ready] },
  );

  return (
    <section className="hero" id="top" ref={root} aria-label="Zayith yogurt drinks">
      <h1 className="hero__title display display--heavy-bold">
        <span className="mask">
          <span>Smooth, creamy,</span>
        </span>
        <span className="mask">
          <span>
            <em>made</em> fresh in Lagos.
          </span>
        </span>
      </h1>
    </section>
  );
}
