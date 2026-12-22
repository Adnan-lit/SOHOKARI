import type { NextConfig } from "next";

// On Vercel, a deployment with no backend address would fail every request.
// Stopping the build keeps the previous deployment live instead.
if (
  process.env.VERCEL &&
  !process.env.API_BASE_URL?.trim() &&
  !process.env.NEXT_PUBLIC_API_BASE_URL?.trim()
) {
  throw new Error(
    "API_BASE_URL is not set. Add API_BASE_URL and NEXT_PUBLIC_API_BASE_URL to this project's environment variables in Vercel.",
  );
}

const backend = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() || "http://localhost:8080";

const nextConfig: NextConfig = {
  transpilePackages: ["@sohokari/api-types"],
  images: {
    // Only photos uploaded to our backend. A wider pattern lets anyone make
    // this server fetch and resize images from any address.
    remotePatterns: [new URL("/uploads/**", backend)],
  },
};

export default nextConfig;
