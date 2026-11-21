"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { scene } from "@/lib/scene";
import { useUI } from "@/lib/store";
import { getAssets } from "@/lib/assets";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const ready = useUI((s) => s.ready);
  const assets = ready ? getAssets() : null;

  useGSAP(
    () => {
      // hidden until the loader lifts (set before first paint)
      gsap.set(".hero__title .mask > span", { yPercent: 115, rotate: 3 });
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: "bottom top",
        onUpdate: (s) => (scene.hero = s.progress),
      });
      // headline drifts up slower than the page and softens
      gsap.to(".hero__title", {
        yPercent: -38,
        opacity: 0.2,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
      });
      gsap.to(".hero .blur-fruit", {
        y: (i) => (i % 2 ? -260 : -420),
        rotate: (i) => (i % 2 ? 40 : -30),
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
      });
    },
    { scope: root },
  );

  useGSAP(
    () => {
      if (!ready) return;
      const tl = gsap.timeline({ delay: 0.05 });
      tl.fromTo(
        ".hero__title .mask > span",
        { yPercent: 115, rotate: 3 },
        { yPercent: 0, rotate: 0, duration: 1.5, ease: "expo.out", stagger: 0.11 },
      )
        .fromTo(
          ".hero__corner",
          { y: 24, opacity: 0 },
          { y: 0, opacity: 1, duration: 1.1, ease: "expo.out", stagger: 0.1 },
          0.5,
        )
        .fromTo(
          ".hero .blur-fruit",
          { scale: 0.6, opacity: 0 },
          { scale: 1, opacity: 0.9, duration: 1.8, ease: "expo.out", stagger: 0.12 },
          0.3,
        );
    },
    { scope: root, dependencies: [ready] },
  );

  return (
    <section className="hero" id="top" ref={root} aria-label="Pomona">
      <h1 className="hero__title display">
        <span className="mask">
          <span>Squeezed at dawn,</span>
        </span>
        <span className="mask">
          <span>
            <em>sipped</em> all day.
          </span>
        </span>
      </h1>

      {(
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="blur-fruit"
            src={assets?.fruitImg.tangerine}
            alt=""
            style={{ width: "22vw", left: "-7vw", top: "52%", opacity: 0 }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="blur-fruit"
            src={assets?.fruitImg.watermelon}
            alt=""
            style={{ width: "20vw", right: "-6vw", top: "8%", opacity: 0, filter: "blur(18px)" }}
          />
        </>
      )}

      <p className="hero__corner hero__corner--l" style={{ opacity: 0 }}>
        Four bold flavours: three juices and a smoothie, pressed fresh and bottled in 350ml.
      </p>
      <div className="hero__corner hero__corner--r" style={{ opacity: 0 }}>
        <span>Scroll to taste</span>
        <span className="scroll-cue" />
      </div>
    </section>
  );
}
