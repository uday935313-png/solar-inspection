"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

import DroneParticles from "./DroneParticles";
import ScrollAnimation from "./ScrollAnimation";

export default function AnimationScene() {
  return (
    <div className="absolute inset-0 z-0">
      <Canvas
        camera={{
          position: [0, 0, 50],
          fov: 60,
        }}
      >
        <ambientLight intensity={2} />

        <directionalLight
          position={[10, 10, 10]}
          intensity={2}
        />

        <DroneParticles />

        <ScrollAnimation />

        <OrbitControls
          enableZoom={false}
          enablePan={false}
          autoRotate={false}
        />
      </Canvas>
    </div>
  );
}