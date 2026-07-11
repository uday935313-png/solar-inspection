"use client";

import Image from "next/image";

export default function Navbar() {
  return (
    <nav className="fixed top-0 left-0 w-full z-50 backdrop-blur-xl bg-black/30 border-b border-yellow-500/20">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-10 py-4">

        {/* Logo */}
        <div className="flex items-center gap-4">
          <Image
            src="/logo.png"
            alt="Logo"
            width={55}
            height={55}
            className="drop-shadow-[0_0_20px_gold]"
          />

          <div>
            <h1 className="text-2xl font-bold text-white">
              AEROVISION AI
            </h1>

            <p className="text-xs tracking-[0.3em] text-yellow-400">
              AUTONOMOUS SOLAR
            </p>
          </div>
        </div>

        {/* Menu */}
        <div className="hidden md:flex items-center gap-10 text-gray-300">

          <a href="#" className="hover:text-yellow-400 transition">
            Home
          </a>

          <a href="#dashboard" className="hover:text-yellow-400 transition">
            Dashboard
          </a>

          <a href="#scan" className="hover:text-yellow-400 transition">
            AI Scan
          </a>

          <a href="#gallery" className="hover:text-yellow-400 transition">
            Gallery
          </a>

          <a href="#contact" className="hover:text-yellow-400 transition">
            Contact
          </a>

        </div>

        {/* Button */}
        <button className="bg-yellow-400 text-black px-6 py-3 rounded-full font-bold hover:scale-105 transition">
          Launch Mission
        </button>

      </div>
    </nav>
  );
}