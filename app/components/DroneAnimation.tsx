"use client";

import DroneCanvas from "./DroneCanvas";

export default function DroneAnimation() {
  return (
    <div className="absolute inset-0 z-0">
      <DroneCanvas />
    </div>
  );
}