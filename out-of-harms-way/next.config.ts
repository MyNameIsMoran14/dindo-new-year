import type { NextConfig } from "next";

const config: NextConfig = {
  turbopack: { root: process.cwd() },
  agentRules: false,
  devIndicators: false,
  experimental: { agentUpgrade: false },
};

export default config;
