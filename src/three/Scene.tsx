"use client";

import { Canvas } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { useState } from "react";
import * as THREE from "three";
import type { Assets } from "@/lib/assets";
import Bottles from "./Bottles";
import Fruits from "./Fruits";

export default function Scene({ assets }: { assets: Assets }) {
  const [dpr, setDpr] = useState(1.5);
  return (
    <Canvas
      className="webgl"
      dpr={[1, dpr]}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
        toneMapping: THREE.NeutralToneMapping,
        toneMappingExposure: 1.05,
      }}
      camera={{ fov: 30, position: [0, 0, 14], near: 0.1, far: 80 }}
      style={{ pointerEvents: "none" }}
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(1.5)} />
      <Environment frames={1} resolution={256}>
        {/* tall strip softboxes → crisp vertical highlights on the PET faces */}
        <Lightformer form="rect" intensity={3} position={[-5, 1, 4]} rotation-y={Math.PI / 3} scale={[1.2, 12, 1]} />
        <Lightformer form="rect" intensity={2.2} position={[5, 1, 3]} rotation-y={-Math.PI / 3} scale={[0.8, 12, 1]} />
        <Lightformer form="rect" intensity={1.4} position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer form="ring" intensity={1.2} color="#ffe2c4" position={[0, 0, -9]} scale={6} />
        <Lightformer form="rect" intensity={0.6} color="#c7a6ff" position={[0, -5, 2]} rotation-x={-Math.PI / 2} scale={[10, 4, 1]} />
      </Environment>
      <ambientLight intensity={0.45} />
      <directionalLight position={[4, 7, 5]} intensity={1.5} color="#fff6ec" />
      <directionalLight position={[-6, 2, -4]} intensity={1.1} color="#ffd6c0" />
      <Bottles assets={assets} />
      <Fruits assets={assets} />
    </Canvas>
  );
}
