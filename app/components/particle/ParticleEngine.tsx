"use client";

import { useEffect, useState } from "react";
import { Points, PointMaterial } from "@react-three/drei";
import { imageToParticles, Particle } from "../utils/imageToParticles";

export default function ParticleEngine() {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    imageToParticles("/drone.png", 3).then((data) => {
      console.log("Particles Loaded:", data.length);
      setParticles(data);
    });
  }, []);

  if (particles.length === 0) return null;

  const positions = new Float32Array(particles.length * 3);

  particles.forEach((p, i) => {
    positions[i * 3] = p.x;
    positions[i * 3 + 1] = p.y;
    positions[i * 3 + 2] = p.z;
  });

  return (
    <Points positions={positions} stride={3}>
      <PointMaterial
        transparent
        color="#FFD700"
        size={0.25}
        sizeAttenuation
        depthWrite={false}
      />
    </Points>
  );
}