import type { NextConfig } from "next";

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
