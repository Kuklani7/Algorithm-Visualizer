import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The badge covers the playground state panel. Errors are still shown.
  devIndicators: false,
  turbopack: { root: import.meta.dirname },
};

export default nextConfig;
