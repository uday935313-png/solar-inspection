"use client";

import { useMemo } from "react";
import { Points, PointMaterial } from "@react-three/drei";
import useScrollProgress from "./useScrollProgress";

export default function DroneParticles() {
  const progress = useScrollProgress();

  const positions = useMemo(() => {
    const count = 8000;
    const array = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 18 + Math.random() * 8;

      array[i * 3] = Math.cos(angle) * radius;
      array[i * 3 + 1] = Math.sin(angle) * radius;
      array[i * 3 + 2] = (Math.random() - 0.5) * 2;
    }

    return array;
  }, []);

  return (
    <group
      scale={[
        1 + progress * 0.4,
        1 + progress * 0.4,
        1 + progress * 0.4,
      ]}
    >
      <Points positions={positions} stride={3}>
        <PointMaterial
          color="#FFD700"
          size={0.15}
          transparent
          depthWrite={false}
          sizeAttenuation
        />
      </Points>
    </group>
  );
}