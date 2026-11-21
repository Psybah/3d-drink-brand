"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { FLAVOURS, SOCIALS } from "@/lib/flavours";
import { scene } from "@/lib/scene";
import { scrollToEl } from "@/lib/smooth";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function Footer() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "top 25%",
        onUpdate: (s) => (scene.outro = s.progress),
      });
      gsap.fromTo(
        ".footer__logo",
        { yPercent: 40, clipPath: "inset(0 0 100% 0)" },
        {
          yPercent: 0,
          clipPath: "inset(0 0 0% 0)",
          ease: "expo.out",
          duration: 1.6,
          scrollTrigger: { trigger: ".footer__logo", start: "top 90%" },
        },
      );
      gsap.from(".footer__lead .mask > span", {
        yPercent: 110,
        duration: 1.3,
        ease: "expo.out",
        stagger: 0.1,
        scrollTrigger: { trigger: ".footer__lead", start: "top 85%" },
      });
    },
    { scope: root },
  );

  return (
    <footer className="footer" id="contact" ref={root}>
      <h2 className="footer__lead display">
        <span className="mask">
          <span>Fruit first,</span>
        </span>
        <span className="mask">
          <span>
            <em>always.</em>
          </span>
        </span>
      </h2>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="footer__logo" src="/brand/logo.png" alt="Pomona" />

      <div className="footer__grid">
        <div>
          <h4>Flavours</h4>
          <ul>
            {FLAVOURS.map((f) => (
              <li key={f.id}>
                <a href="#shop" onClick={(e) => (e.preventDefault(), scrollToEl("#shop"))}>
                  {f.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4>Order</h4>
          <ul>
            <li>
              <a href={`https://wa.me/${SOCIALS.whatsappNumber}`} target="_blank" rel="noreferrer">
                WhatsApp
              </a>
            </li>
            <li>
              <a href="#combos" onClick={(e) => (e.preventDefault(), scrollToEl("#combos"))}>
                Combos & boxes
              </a>
            </li>
          </ul>
        </div>
        <div>
          <h4>Follow</h4>
          <ul>
            <li>
              <a href={SOCIALS.instagram} target="_blank" rel="noreferrer">Instagram</a>
            </li>
            <li>
              <a href={SOCIALS.tiktok} target="_blank" rel="noreferrer">TikTok</a>
            </li>
            <li>
              <a href={SOCIALS.x} target="_blank" rel="noreferrer">X</a>
            </li>
          </ul>
        </div>
      </div>

      <div className="footer__base">
        <span>© 2026 Pomona. All rights reserved.</span>
        <span>
          Designed & developed by <a href="#top">Cybersmith</a>
        </span>
      </div>
    </footer>
  );
}
