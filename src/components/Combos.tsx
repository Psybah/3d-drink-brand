"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { PlusIcon } from "@phosphor-icons/react";
import { COMBOS, FLAVOURS, FLAVOUR_BY_ID, naira } from "@/lib/flavours";
import { scene } from "@/lib/scene";
import { useUI } from "@/lib/store";
import { addCombo } from "@/lib/cart-actions";
import { cardPath } from "@/lib/notch";
import { Roll } from "./ui";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function Combos() {
  const root = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const cardSvg = useRef<SVGSVGElement>(null);
  const cardPathEl = useRef<SVGPathElement>(null);

  // purple card: 8px gap all round, dipping around the dock with the same gap.
  // The dip melts flat as the card scrolls up past the dock; phones (floating
  // dock) get a plain rounded card.
  useEffect(() => {
    const sec = root.current;
    const dock = document.querySelector<HTMLElement>(".dock");
    if (!sec) return;
    let last = "";
    const draw = () => {
      const W = sec.clientWidth;
      const H = sec.clientHeight;
      const floating = window.innerWidth <= 820;
      const g = parseFloat(getComputedStyle(sec).getPropertyValue("--card-gap")) || 8;
      const R = floating ? 24 : 32;
      const dh = dock?.offsetHeight ?? 66;
      const travel = window.innerHeight - sec.getBoundingClientRect().bottom;
      scene.comboLift = Math.max(0, travel) / window.innerHeight;
      const k = floating ? 0 : 1 - Math.min(1, Math.max(0, travel / (dh * 1.4)));
      const key = `${W}|${H}|${dock?.offsetWidth}|${k.toFixed(3)}`;
      if (key === last) return;
      last = key;
      cardSvg.current?.setAttribute("viewBox", `0 0 ${W} ${H}`);
      cardPathEl.current?.setAttribute(
        "d",
        cardPath(W, H, g, R, floating ? 0 : (dock?.offsetWidth ?? 360), dh, 1 - Math.pow(1 - k, 2)),
      );
    };
    draw();
    gsap.ticker.add(draw);
    return () => gsap.ticker.remove(draw);
  }, []);
  const { comboStep, setComboStep, duo, trio, setSlot } = useUI();
  const combo = COMBOS[comboStep];
  const picks = combo.id === "duo" ? duo : combo.id === "trio" ? trio : combo.fixed!;

  useGSAP(
    () => {
      // shop → combos hand-off (shop is pinned, so measure from this section)
      ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "top top",
        onUpdate: (s) => (scene.shopOut = s.progress),
      });
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: () => `+=${window.innerHeight * 3.3}`,
        pin: true,
        anticipatePin: 1,
        onUpdate: (s) => {
          // 0–0.82: duo → trio → box; 0.82–1: carton closes and leaves (outro)
          const p = Math.min(1, s.progress / 0.82);
          scene.combo = p;
          scene.outro = Math.max(0, (s.progress - 0.82) / 0.18);
          const step = p < 0.34 ? 0 : p < 0.67 ? 1 : 2;
          if (step !== useUI.getState().comboStep) setComboStep(step);
        },
      });
    },
    { scope: root },
  );

  useEffect(() => {
    if (card.current) {
      gsap.fromTo(
        card.current.children,
        { y: 14, opacity: 0, filter: "blur(6px)" },
        { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.9, ease: "expo.out", stagger: 0.06 },
      );
    }
  }, [comboStep]);

  return (
    <section className="combos" id="combos" ref={root} aria-label="Combos">
      <svg className="combos__card" ref={cardSvg} aria-hidden>
        <path ref={cardPathEl} />
      </svg>
      <div className="combos__col ui">
        <h2 className="display">
          Better <em>together</em>
        </h2>
        <div className="combo-card" ref={card}>
          <h3 className="display">{combo.name}</h3>
          <p>{combo.description}</p>

          {combo.fixed ? (
            <div className="picks" aria-label="Contents">
              {combo.fixed.map((id, k) => (
                <i key={k} className="dot" style={{ background: FLAVOUR_BY_ID[id].liquid }} title={FLAVOUR_BY_ID[id].name} />
              ))}
            </div>
          ) : (
            <div className="slots">
              {picks.map((pick, slot) => (
                <div className="slot" key={slot} role="group" aria-label={`Bottle ${slot + 1}`}>
                  {FLAVOURS.map((f) => (
                    <button
                      key={f.id}
                      className="swatch"
                      style={{ ["--c" as string]: f.liquid }}
                      aria-pressed={pick === f.id}
                      aria-label={`Bottle ${slot + 1}: ${f.name}`}
                      title={f.name}
                      onClick={() => setSlot(combo.id as "duo" | "trio", slot, f.id)}
                    />
                  ))}
                </div>
              ))}
            </div>
          )}

          <div className="combo-buy">
            <span className="price">{naira(combo.price)}</span>
            <button className="btn" onClick={() => addCombo(combo, [...picks])}>
              <PlusIcon size={16} weight="bold" />
              <Roll>{`Add ${combo.name.replace("The ", "")}`}</Roll>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
