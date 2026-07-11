"use client";

import { useState } from "react";
import dynamic from "next/dynamic";

import Hero from "./components/Hero";
import ScrollController from "./components/ScrollController";

import UploadSection from "./components/UploadSection";
import DetectionResults from "./components/DetectionResults";
import DroneStatus from "./components/DroneStatus";
import ImageGallery from "./components/ImageGallery";
import RiskGauge from "./components/RiskGauge";

const MapComponent = dynamic(
  () => import("./components/MapComponent"),
  {
    ssr: false,
  }
);

export default function Home() {
  const [result, setResult] = useState({
    defect: "Waiting for scan",
    confidence: "0%",
    risk: "NONE",
  });

  const [scanImage, setScanImage] = useState<string | null>(null);

  return (
    <>
      {/* Scroll Animation Controller */}
      <ScrollController />

      {/* Hero Section */}
      <Hero />

      {/* Dashboard */}
      <main
        id="dashboard"
        className="min-h-screen bg-black text-white p-10"
      >
        {/* Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-10">
          {[
            "SYSTEM ONLINE",
            "AI ACTIVE",
            "GPS CONNECTED",
            "VISION READY",
          ].map((item) => (
            <div
              key={item}
              className="bg-[#0b0b0b] border border-yellow-500/20 rounded-xl p-5 text-center hover:border-yellow-400 transition"
            >
              {item}
            </div>
          ))}
        </div>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-10">
          <div className="space-y-8">
            <div id="scan">
              <UploadSection
                setResult={setResult}
                setScanImage={setScanImage}
              />
            </div>

            <DroneStatus />

            <MapComponent />

            <div id="gallery">
              <ImageGallery />
            </div>
          </div>

          <div className="space-y-8">
            <DetectionResults
              result={result}
              scanImage={scanImage}
            />

            <RiskGauge result={result} />
          </div>
        </div>
      </main>
    </>
  );
}