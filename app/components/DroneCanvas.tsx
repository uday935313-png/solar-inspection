"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import ParticleEngine from "./particle/ParticleEngine";

export default function DroneCanvas() {
  return (
    <div
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 2 }}
    >
      <Canvas
        gl={{ alpha: true, antialias: true }}
        camera={{
          position: [0, 0, 50],
          fov: 60,
        }}
      >
        <ambientLight intensity={1.5} />

        <directionalLight
          position={[10, 10, 10]}
          intensity={2}
        />

        <ParticleEngine />

        <OrbitControls
          enableZoom={false}
          enablePan={false}
          autoRotate={false}
        />
      </Canvas>
    </div>
  );
}