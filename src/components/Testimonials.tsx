"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { FLAVOUR_BY_ID } from "@/lib/flavours";
import { REVIEWS } from "@/lib/reviews";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Cover-flow reviews: tilted 3D cards, the active one steps forward; quote below. */
export default function Testimonials() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(2);
  const hold = useRef(false);
  const inView = useRef(false);
  const n = REVIEWS.length;

  const go = useCallback((i: number) => setActive(Math.max(0, Math.min(n - 1, i))), [n]);

  useGSAP(
    () => {
      gsap.from(".testi__title .mask > span", {
        yPercent: 110,
        duration: 1.3,
        ease: "expo.out",
        scrollTrigger: { trigger: root.current, start: "top 70%" },
      });
      gsap.from(".coverflow__card", {
        y: 80,
        opacity: 0,
        duration: 1.2,
        ease: "expo.out",
        stagger: 0.06,
        clearProps: "y,opacity",
        scrollTrigger: { trigger: root.current, start: "top 60%" },
      });
      ScrollTrigger.create({
        trigger: root.current,
        start: "top 70%",
        end: "bottom 30%",
        onToggle: (s) => (inView.current = s.isActive),
      });
    },
    { scope: root },
  );

  // gentle autoplay while on screen (pauses on hover / touch)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      if (!inView.current || hold.current) return;
      setActive((a) => (a + 1) % n);
    }, 5200);
    return () => clearInterval(id);
  }, [n]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!inView.current) return;
      if (e.key === "ArrowRight") setActive((a) => Math.min(n - 1, a + 1));
      if (e.key === "ArrowLeft") setActive((a) => Math.max(0, a - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [n]);

  const startX = useRef<number | null>(null);
  const r = REVIEWS[active];

  return (
    <section className="testi" id="reviews" ref={root} aria-label="Reviews">
      <h2 className="testi__title display">
        <span className="mask">
          <span>
            Overheard at the <em>fridge</em>
          </span>
        </span>
      </h2>

      <div
        className="coverflow"
        onPointerEnter={() => (hold.current = true)}
        onPointerLeave={() => (hold.current = false)}
        onPointerDown={(e) => (startX.current = e.clientX)}
        onPointerUp={(e) => {
          if (startX.current === null) return;
          const dx = e.clientX - startX.current;
          if (Math.abs(dx) > 40) go(active + (dx < 0 ? 1 : -1));
          startX.current = null;
        }}
      >
        {REVIEWS.map((rv, i) => {
          const offset = i - active;
          const abs = Math.abs(offset);
          const f = FLAVOUR_BY_ID[rv.flavour];
          return (
            <button
              key={i}
              className={`coverflow__card ${offset === 0 ? "is-active" : ""}`}
              style={{
                ["--o" as string]: offset,
                ["--abs" as string]: abs,
                ["--bg" as string]: f.bg,
                ["--deep" as string]: f.deep,
                zIndex: 100 - abs,
                opacity: abs > 2 ? 0 : 1 - abs * 0.22,
                pointerEvents: abs > 2 ? "none" : "auto",
              }}
              onClick={() => go(i)}
              aria-label={`Review ${i + 1} of ${n}: ${rv.name}`}
              aria-current={offset === 0}
            >
              {rv.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="coverflow__photo" src={rv.photo} alt="" draggable={false} />
              ) : (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="coverflow__fruit coverflow__fruit--a" src={`/fruit/${rv.fruits[0]}.webp`} alt="" draggable={false} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="coverflow__fruit coverflow__fruit--b" src={`/fruit/${rv.fruits[1]}.webp`} alt="" draggable={false} />
                </>
              )}
            </button>
          );
        })}
      </div>

      <figure className="testi__quote" key={active} aria-live="polite">
        <blockquote className="display">“{r.quote}”</blockquote>
        <figcaption>{r.name}</figcaption>
      </figure>

    </section>
  );
}
