"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Assets } from "@/lib/assets";
import { FLAVOURS } from "@/lib/flavours";
import { dwell, scene } from "@/lib/scene";
import { getLenis, startLenis } from "@/lib/smooth";
import { useUI } from "@/lib/store";
import Loader from "./Loader";
import { Cart, Dock, Menu, Toast, TopNav } from "./Chrome";
import Hero from "./Hero";
import Flavours from "./Flavours";
import Shop from "./Shop";
import Combos from "./Combos";
import Footer from "./Footer";
import FruitLayer from "./FruitLayer";

const Scene = dynamic(() => import("@/three/Scene"), { ssr: false });

export default function Experience() {
  const [assets, setAssets] = useState<Assets | null>(null);

  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    const lenis = startLenis();
    lenis.stop();

    const onMove = (e: PointerEvent) => {
      scene.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      scene.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    // global driver: one fixed background that blends between section colours
    // (no hard section edges), flavour edge glows, nav theme
    const root = document.documentElement;
    const hex = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
    const CREAM = hex("#f6f0e7");
        const BGS = FLAVOURS.map((f) => hex(f.bg));
    const mixc = (a: number[], b: number[], t: number) => a.map((v, k) => v + (b[k] - v) * t);
    const ease = (t: number) => t * t * (3 - 2 * t);
    const cur = [...CREAM];
    let lastGlow = "";
    let lastNav = "";
    let lastBg = "";
    const drive = (_t: number, dtMs: number) => {
      const shopBg = BGS[((Math.round(scene.shopIndex) % 4) + 4) % 4];
      let target: number[];
      if (scene.outro > 0) target = CREAM;
      else if (scene.shopOut > 0) target = mixc(shopBg, CREAM, ease(scene.shopOut));
      else if (scene.shopIn > 0) target = mixc(BGS[3], shopBg, ease(scene.shopIn));
      else if (scene.hero < 1) target = mixc(CREAM, BGS[0], ease(scene.hero));
      else {
        const fe = dwell(scene.flav);
        const i = Math.min(3, Math.floor(fe));
        target = mixc(BGS[i], BGS[Math.min(3, i + 1)], ease(fe - i));
      }
      const k = 1 - Math.exp(-(dtMs / 1000) * 9);
      for (let c = 0; c < 3; c++) cur[c] += (target[c] - cur[c]) * k;
      const bg = `rgb(${cur.map((v) => Math.round(v)).join(",")})`;
      if (bg !== lastBg) {
        root.style.setProperty("--page-bg", bg);
        lastBg = bg;
      }

      const showcase = scene.hero > 0.5 && scene.shopIn < 0.5;
      const f = FLAVOURS[Math.max(0, Math.min(3, Math.round(dwell(scene.flav))))];
      const glow = showcase ? f.glow.join() + ",1" : "0";
      if (glow !== lastGlow) {
        if (showcase) {
          root.style.setProperty("--glow-a", f.glow[0]);
          root.style.setProperty("--glow-b", f.glow[1]);
        }
        root.style.setProperty("--glow-o", showcase ? "0.32" : "0");
        lastGlow = glow;
      }
      // white logo while the purple bundles card sits under it
      const card = document.getElementById("combos")?.getBoundingClientRect();
      const nav = card && card.top < 40 && card.bottom > 60 ? "dark" : "light";
      if (nav !== lastNav) {
        root.dataset.nav = nav;
        lastNav = nav;
      }
    };
    gsap.ticker.add(drive);

    return () => {
      window.removeEventListener("pointermove", onMove);
      gsap.ticker.remove(drive);
    };
  }, []);

  const ready = useUI((s) => s.ready);
  useEffect(() => {
    if (!ready) return;
    getLenis()?.start();
    // fonts and late layout can shift pin positions
    const id = setTimeout(() => ScrollTrigger.refresh(), 50);
    return () => clearTimeout(id);
  }, [ready]);

  return (
    <>
      <Loader onAssets={setAssets} />
      <div className="page-bg" aria-hidden />
      <div className="edge-glow" aria-hidden />
      <FruitLayer />
      {assets && <Scene assets={assets} />}
      <div className="grain" aria-hidden />
      <TopNav />
      <Dock />
      <Menu />
      <Cart />
      <Toast />
      <main>
        <Hero />
        <Flavours />
        <Shop />
        <Combos />
      </main>
      <Footer />
    </>
  );
}
