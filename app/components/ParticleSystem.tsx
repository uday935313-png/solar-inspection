
"use client";

import { useEffect, useMemo, useState } from "react";
import { BufferAttribute, BufferGeometry } from "three";
import { Points, PointMaterial } from "@react-three/drei";

import {
  imageToParticles,
  Particle,
} from "./utils/imageToParticles";

export default function ParticleSystem() {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    async function loadParticles() {
      try {
        const data = await imageToParticles("/drone.png", 4);
        console.log("Particles Loaded:", data.length);
        setParticles(data);
      } catch (error) {
        console.error(error);
      }
    }

    loadParticles();
  }, []);

  const geometry = useMemo(() => {
    const geo = new BufferGeometry();

    if (particles.length === 0) return geo;

    const positions = new Float32Array(particles.length * 3);

    particles.forEach((particle, index) => {
      positions[index * 3] = particle.x;
      positions[index * 3 + 1] = particle.y;
      positions[index * 3 + 2] = particle.z;
    });

    geo.setAttribute(
      "position",
      new BufferAttribute(positions, 3)
    );

    return geo;
  }, [particles]);

  if (particles.length === 0) return null;

  return (
    <Points geometry={geometry}>
      <PointMaterial
        transparent
        color="#FFD700"
        size={0.7}
        sizeAttenuation
        depthWrite={false}
      />
    </Points>
  );
}