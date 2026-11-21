"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { PlusIcon } from "@phosphor-icons/react";
import { FLAVOURS, naira } from "@/lib/flavours";
import { dwell, scene } from "@/lib/scene";
import { useUI } from "@/lib/store";
import { getAssets } from "@/lib/assets";
import { addFlavour } from "@/lib/cart-actions";
import { Roll } from "./ui";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function Flavours() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const ready = useUI((s) => s.ready);
  const assets = ready ? getAssets() : null;

  useGSAP(
    () => {
      const words = gsap.utils.toArray<HTMLElement>(".panel__word", root.current);
      const bars = gsap.utils.toArray<HTMLElement>(".flavours__progress b", root.current);
      const infos = gsap.utils.toArray<HTMLElement>(".panel__info, .panel__buy", root.current);

      const render = (f: number) => {
        const fe = dwell(f);
        if (track.current) track.current.style.transform = `translate3d(${-fe * 100}vw,0,0)`;
        words.forEach((w, i) => {
          // the word travels at ~55% of its panel's speed → horizontal parallax
          w.style.transform = `translate(-50%,-50%) translate3d(${(i - fe) * -45}vw,0,0)`;
        });
        root.current?.querySelectorAll<HTMLElement>(".panel .blur-fruit").forEach((b) => {
          const i = +(b.dataset.i ?? 0);
          b.style.transform = `translate3d(${(i - fe) * 38}vw,0,0) rotate(${(i - fe) * 50}deg)`;
        });
        infos.forEach((el) => {
          const i = +(el.dataset.i ?? 0);
          const d = Math.abs(i - fe);
          el.style.opacity = String(Math.max(0, 1 - d * 1.6));
          el.style.transform = `translate3d(${(i - fe) * -12}vw,0,0)`;
        });
        bars.forEach((b, i) => (b.style.transform = `scaleX(${Math.min(1, Math.max(0, fe - i + 1))})`));
      };

      render(0);
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: () => `+=${window.innerHeight * 3.4}`,
        pin: true,
        anticipatePin: 1,
        onUpdate: (s) => {
          // small lead-in/out so the first and last flavour get a dwell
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
      <div className="flavours__progress" aria-hidden>
        {FLAVOURS.map((f) => (
          <i key={f.id}>
            <b />
          </i>
        ))}
      </div>
      <div className="flavours__track" ref={track}>
        {FLAVOURS.map((f, i) => (
          <article
            key={f.id}
            className="panel"
            style={{ ["--bg" as string]: f.bg, ["--deep" as string]: f.deep }}
            aria-label={f.name}
          >
            <span className="panel__word display" aria-hidden>
              {f.word}
            </span>
            {(
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className="blur-fruit"
                  data-i={i}
                  src={assets?.fruitImg[f.fruits[0]]}
                  alt=""
                  style={{ width: "19vw", left: i % 2 ? "auto" : "-5vw", right: i % 2 ? "-5vw" : "auto", top: "14%" }}
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className="blur-fruit"
                  data-i={i}
                  src={assets?.fruitImg[f.fruits[1]]}
                  alt=""
                  style={{
                    width: "13vw",
                    right: i % 2 ? "auto" : "14vw",
                    left: i % 2 ? "16vw" : "auto",
                    bottom: "-4vw",
                    filter: "blur(10px)",
                  }}
                />
              </>
            )}
            <div className="panel__index">
              <b>0{i + 1}</b>
              <span className="pill">{f.kind}</span>
            </div>
            <div className="panel__info" data-i={i}>
              <div className="panel__ingr">
                {f.ingredients.map((x) => (
                  <span key={x} className="pill">
                    {x}
                  </span>
                ))}
              </div>
              <h3 className="display">{f.name}</h3>
              <p>{f.description}</p>
            </div>
            <div className="panel__buy" data-i={i}>
              <div className="price">
                {naira(f.price)}
                <small>{f.volume.toUpperCase()}</small>
              </div>
              <button className="btn" onClick={() => addFlavour(f)}>
                <PlusIcon size={16} weight="bold" />
                <Roll>Add to cart</Roll>
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
