import type { NextConfig } from "next";

// Served under a sub-path when NEXT_PUBLIC_BASE_PATH is set, e.g. "/lms" for
// learn.citech.live/lms (the website forwards /lms to this app).
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  // Produces a self-contained .next/standalone server with only the
  // dependencies actually used, so the Docker runtime image doesn't need
  // the full node_modules tree copied in.
  output: "standalone",
  ...(basePath ? { basePath } : {}),
  async redirects() {
    // The bare address of this app (e.g. its own vercel.app URL) opens the LMS
    return basePath ? [{ source: "/", destination: basePath, basePath: false, permanent: false }] : [];
  },
};

export default nextConfig;
