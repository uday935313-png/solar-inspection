import type { NextConfig } from "next";

// The browser only talks to this website. It passes these addresses on to the two Python servers.
const monitor = process.env.MONITOR_URL || "http://127.0.0.1:8020";
const scanner = process.env.SCANNER_URL || "http://127.0.0.1:5000";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      { source: "/api/overview", destination: `${monitor}/api/overview` },
      { source: "/api/readings", destination: `${monitor}/api/readings` },
      { source: "/readings.csv", destination: `${monitor}/readings.csv` },
      { source: "/photos/:name", destination: `${monitor}/photos/:name` },
      { source: "/detect", destination: `${scanner}/detect` },
      { source: "/results/:name", destination: `${scanner}/results/:name` },
    ];
  },
};

export default nextConfig;
