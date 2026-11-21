"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { scene } from "@/lib/scene";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** PLACEHOLDER reviews — replace with real customer quotes before launch. */
const QUOTES = [
  { q: "Tangy blend at 7am is my whole personality now.", n: "Ada" },
  { q: "I bought one Liquid bliss. Then I bought the Box.", n: "Tobi" },
  { q: "Refreshing red tastes like a cold glass of sunshine.", n: "Kemi" },
  { q: "My kids fight over the Tropical. I hide it now.", n: "Mrs. Bello" },
  { q: "Finally, a juice that tastes like the actual fruit.", n: "Femi" },
  { q: "The Duo is my Friday reward. Non-negotiable.", n: "Zainab" },
  { q: "Ice-cold Tangy after the gym hits different.", n: "Chidi" },
];

const LANES = [0.14, 0.34, 0.55, 0.76, 0.92];

interface Bubble {
  el: HTMLDivElement;
  lane: number;
  y: number;
  speed: number;
  phase: number;
  quote: number;
  held: boolean;
  popping: number; // ms timestamp when popped, 0 = alive
}

export default function Testimonials() {
  const root = useRef<HTMLElement>(null);
  const pool = useRef<HTMLDivElement>(null);
  const bubbleEls = useRef<(HTMLDivElement | null)[]>([]);

  useGSAP(
    () => {
      ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "top 35%",
        onUpdate: (s) => (scene.outro = s.progress),
      });
      gsap.from(".testi__title .mask > span", {
        yPercent: 110,
        duration: 1.3,
        ease: "expo.out",
        scrollTrigger: { trigger: root.current, start: "top 70%" },
      });
    },
    { scope: root },
  );

  useEffect(() => {
    const poolEl = pool.current;
    if (!poolEl) return;
    let next = LANES.length;
    let running = false;
    // phones get three lanes so bubbles never overlap
    const narrow = poolEl.clientWidth < 700;
    const lanes = narrow ? [0.27, 0.73, 0.5] : LANES;
    bubbleEls.current.forEach((el, i) => el && (el.style.display = i < lanes.length ? "" : "none"));
    const bubbles: Bubble[] = bubbleEls.current.slice(0, lanes.length).map((el, i) => ({
      el: el!,
      lane: i,
      y: 0,
      speed: 34 + (i % 3) * 9,
      phase: i * 1.7,
      quote: i,
      held: false,
      popping: 0,
    }));

    const place = () => {
      const h = poolEl.clientHeight;
      // stagger the starting heights so the pool is never empty
      bubbles.forEach((b, i) => (b.y = h * (0.25 + ((i * 0.37) % 1) * 0.85)));
    };
    place();

    const fill = (b: Bubble) => {
      const q = QUOTES[b.quote % QUOTES.length];
      b.el.querySelector("p")!.textContent = `“${q.q}”`;
      b.el.querySelector("span")!.textContent = q.n;
    };
    bubbles.forEach(fill);

    const pop = (b: Bubble) => {
      if (b.popping) return;
      b.popping = performance.now();
      b.el.classList.add("is-popping");
    };

    const tick = (time: number, dtMs: number) => {
      if (!running) return;
      const dt = Math.min(dtMs, 50) / 1000;
      const h = poolEl.clientHeight;
      const w = poolEl.clientWidth;
      const now = performance.now();
      bubbles.forEach((b) => {
        const size = b.el.offsetWidth;
        if (b.popping) {
          if (now - b.popping > 700) {
            // respawn below the pool with the next review
            b.popping = 0;
            b.el.classList.remove("is-popping");
            // next review that isn't already floating
            const shown = new Set(bubbles.map((o) => o.quote % QUOTES.length));
            do b.quote = next++ % QUOTES.length;
            while (shown.has(b.quote));
            fill(b);
            b.y = h + size * 0.6;
          }
          return;
        }
        if (!b.held) b.y -= b.speed * dt;
        if (b.y < size * 0.42) pop(b); // reached the surface
        const wobble = Math.sin(time * 0.9 + b.phase) * (narrow ? 8 : 18);
        const x = lanes[b.lane] * w - size / 2 + wobble;
        const squish = 1 + Math.sin(time * 2.2 + b.phase) * 0.025;
        b.el.style.transform = `translate3d(${x}px, ${b.y - size / 2}px, 0) scale(${squish}, ${2 - squish})`;
      });
    };

    const handlers = bubbles.map((b) => {
      const enter = () => (b.held = true);
      const leave = () => (b.held = false);
      const click = () => pop(b);
      b.el.addEventListener("pointerenter", enter);
      b.el.addEventListener("pointerleave", leave);
      b.el.addEventListener("click", click);
      return () => {
        b.el.removeEventListener("pointerenter", enter);
        b.el.removeEventListener("pointerleave", leave);
        b.el.removeEventListener("click", click);
      };
    });

    const st = ScrollTrigger.create({
      trigger: root.current,
      start: "top bottom",
      end: "bottom top",
      onToggle: (s) => (running = s.isActive),
    });
    gsap.ticker.add(tick);
    window.addEventListener("resize", place);
    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("resize", place);
      handlers.forEach((off) => off());
      st.kill();
    };
  }, []);

  return (
    <section className="testi" id="reviews" ref={root} aria-label="Reviews">
      <h2 className="testi__title display">
        <span className="mask">
          <span>
            Overheard at the <em>fridge</em>
          </span>
        </span>
      </h2>
      <div className="pool" ref={pool}>
        <svg className="pool__surface" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden>
          <path d="M0 30 C 180 0 360 60 540 30 S 900 0 1080 30 S 1260 60 1440 30 V60 H0 Z" />
          <path d="M0 30 C 180 0 360 60 540 30 S 900 0 1080 30 S 1260 60 1440 30 V60 H0 Z" />
        </svg>
        <div className="fizz" aria-hidden>
          {Array.from({ length: 18 }, (_, i) => (
            <i
              key={i}
              style={{
                left: `${(i * 53) % 100}%`,
                width: 6 + (i % 4) * 4,
                height: 6 + (i % 4) * 4,
                animationDuration: `${5 + (i % 5) * 1.4}s`,
                animationDelay: `${-(i * 0.9)}s`,
              }}
            />
          ))}
        </div>
        {LANES.map((_, i) => (
          <div key={i} className="bubble" ref={(el) => void (bubbleEls.current[i] = el)} role="figure">
            <p />
            <span />
            {Array.from({ length: 8 }, (_, k) => (
              <b key={k} style={{ ["--a" as string]: `${k * 45}deg` }} aria-hidden />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
