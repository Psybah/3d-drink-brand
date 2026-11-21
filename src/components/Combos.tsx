"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { PlusIcon } from "@phosphor-icons/react";
import { COMBOS, FLAVOURS, FLAVOUR_BY_ID, naira } from "@/lib/flavours";
import { scene } from "@/lib/scene";
import { useUI } from "@/lib/store";
import { getLenis } from "@/lib/smooth";
import { addCombo } from "@/lib/cart-actions";
import { Roll } from "./ui";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const STOPS = [0.16, 0.5, 0.86];

export default function Combos() {
  const root = useRef<HTMLElement>(null);
  const st = useRef<ScrollTrigger | null>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const ink = useRef<HTMLSpanElement>(null);
  const card = useRef<HTMLDivElement>(null);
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
      st.current = ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: () => `+=${window.innerHeight * 2.6}`,
        pin: true,
        anticipatePin: 1,
        onUpdate: (s) => {
          scene.combo = s.progress;
          const step = s.progress < 0.34 ? 0 : s.progress < 0.67 ? 1 : 2;
          if (step !== useUI.getState().comboStep) setComboStep(step);
        },
      });
    },
    { scope: root },
  );

  useEffect(() => {
    const btn = tabs.current?.querySelectorAll("button")[comboStep];
    if (btn && ink.current) {
      ink.current.style.width = `${btn.offsetWidth}px`;
      ink.current.style.transform = `translateX(${btn.offsetLeft}px)`;
    }
    if (card.current) {
      gsap.fromTo(
        card.current.children,
        { y: 14, opacity: 0, filter: "blur(6px)" },
        { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.9, ease: "expo.out", stagger: 0.06 },
      );
    }
  }, [comboStep]);

  const goStep = (i: number) => {
    const s = st.current;
    if (!s) return;
    getLenis()?.scrollTo(s.start + (s.end - s.start) * STOPS[i], { duration: 1.4 });
  };

  return (
    <section className="combos" id="combos" ref={root} aria-label="Combos">
      <div className="combos__col ui">
        <h2 className="display">
          Better <em>together</em>
        </h2>
        <div className="tabs" role="tablist" ref={tabs}>
          <span className="tabs__ink" ref={ink} />
          {COMBOS.map((c, i) => (
            <button key={c.id} role="tab" aria-selected={i === comboStep} onClick={() => goStep(i)}>
              {c.name.replace("The ", "")}
            </button>
          ))}
        </div>

        <div className="combo-card" ref={card}>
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
