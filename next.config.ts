import type { NextConfig } from "next";
import { securityHeaders } from "./src/security-headers";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The badge covers the playground state panel. Errors are still shown.
  devIndicators: false,
  turbopack: { root: import.meta.dirname },
  headers: () => Promise.resolve(securityHeaders(process.env.NODE_ENV === "development")),
};

export default nextConfig;
