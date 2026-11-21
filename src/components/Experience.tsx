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
import { Cart, Cursor, Dock, Menu, Toast, TopNav } from "./Chrome";
import Hero from "./Hero";
import Flavours from "./Flavours";
import Shop from "./Shop";
import Combos from "./Combos";
import Footer from "./Footer";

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

    // global driver: edge glows, nav theme
    const root = document.documentElement;
    let lastGlow = "";
    let lastNav = "";
    const drive = () => {
      let glow: [string, string] = ["#b99cff", "#ffb347"];
      if (scene.hero > 0.5 && scene.shopIn < 0.5) {
        const f = FLAVOURS[Math.max(0, Math.min(3, Math.round(dwell(scene.flav))))];
        glow = f.glow;
      } else if (scene.shopIn >= 0.5 && scene.shopOut < 0.5) {
        const i = ((Math.round(scene.shopIndex) % 4) + 4) % 4;
        glow = FLAVOURS[i].glow;
      } else if (scene.shopOut >= 0.5 && scene.outro < 0.5) {
        glow = ["#c58bff", "#ffd38a"];
      }
      const key = glow.join();
      if (key !== lastGlow) {
        root.style.setProperty("--glow-a", glow[0]);
        root.style.setProperty("--glow-b", glow[1]);
        lastGlow = key;
      }
      const nav = scene.shopOut > 0.92 && scene.outro < 0.5 ? "dark" : "light";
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
      <div className="edge-glow" aria-hidden />
      {assets && <Scene assets={assets} />}
      <div className="grain" aria-hidden />
      <TopNav />
      <Dock />
      <Menu />
      <Cart />
      <Toast />
      <Cursor />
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
