import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produces a self-contained .next/standalone server with only the
  // dependencies actually used, so the Docker runtime image doesn't need
  // the full node_modules tree copied in.
  output: "standalone",
};

export default nextConfig;
