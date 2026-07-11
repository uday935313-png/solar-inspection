"use client";

import Image from "next/image";
import AnimationScene from "./animation/AnimationScene";

export default function Hero() {
  return (
    <section className="relative h-screen overflow-hidden bg-black">

      {/* New Animation System */}
      <AnimationScene />

      {/* Overlay */}
      <div className="absolute inset-0 bg-black/20 z-10" />

      {/* Hero Content */}
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center">

        <Image
          src="/logo.png"
          alt="AeroVision AI"
          width={120}
          height={120}
          priority
          className="mb-6"
        />

        <h1 className="text-7xl font-black text-white">
          AEROVISION AI
        </h1>

        <p className="mt-4 text-center tracking-[0.35em] text-yellow-400">
          AUTONOMOUS SOLAR INTELLIGENCE PLATFORM
        </p>

        <button className="mt-8 rounded-full bg-yellow-500 px-8 py-3 font-bold text-black transition hover:bg-yellow-400">
          START INSPECTION
        </button>

        <div className="absolute bottom-10 flex flex-col items-center">
          <span className="animate-bounce text-4xl text-yellow-400">
            ⌄
          </span>

          <p className="text-sm tracking-[0.3em] text-yellow-400">
            SCROLL
          </p>
        </div>

      </div>
    </section>
  );
}