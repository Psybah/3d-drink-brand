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
      gsap.from(".combos__col > *", {
        y: 40,
        opacity: 0,
        duration: 1.2,
        ease: "expo.out",
        stagger: 0.07,
        scrollTrigger: { trigger: root.current, start: "top 60%" },
      });
    },
    { scope: root },
  );

  // sliding tab indicator
  useEffect(() => {
    const btn = tabs.current?.querySelectorAll("button")[comboStep];
    if (btn && ink.current) {
      ink.current.style.width = `${btn.offsetWidth}px`;
      ink.current.style.transform = `translateX(${btn.offsetLeft}px)`;
    }
    if (card.current) {
      gsap.fromTo(
        card.current.children,
        { y: 22, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, ease: "expo.out", stagger: 0.05 },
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
        <p className="eyebrow">Bundles</p>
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
          <h3 className="display">{combo.name}</h3>
          <p className="tag">{combo.tagline}</p>
          <p>{combo.description}</p>

          {combo.fixed ? (
            <ul className="box-list">
              {combo.fixed.map((id, k) => (
                <li key={k}>
                  <i style={{ background: FLAVOUR_BY_ID[id].liquid }} />
                  {FLAVOUR_BY_ID[id].name}
                </li>
              ))}
            </ul>
          ) : (
            <div className="slots">
              {picks.map((pick, slot) => (
                <div className="slot" key={slot}>
                  <span>Bottle {slot + 1}</span>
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

      <div className="combos__steps" aria-hidden>
        {COMBOS.map((c, i) => (
          <span key={c.id} className={i === comboStep ? "is-on" : ""}>
            0{i + 1} — {c.name.replace("The ", "")}
          </span>
        ))}
      </div>
    </section>
  );
}
