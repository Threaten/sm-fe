import type { NextConfig } from "next";
import path from "node:path";
import { imageHosts } from "./lib/backend";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  turbopack: {
    root: path.resolve(process.cwd(), ".."),
  },
  images: {
    // CMS uploads are resized to the visitor's screen and served as WebP from this site
    // (components/CmsImage.tsx). AVIF is smaller still but far slower to encode on the server.
    remotePatterns: imageHosts.flatMap((hostname) =>
      (["https", "http"] as const).map((protocol) => ({ protocol, hostname, pathname: "/api/**" })),
    ),
    formats: ["image/webp"],
    deviceSizes: [400, 640, 828, 1080, 1440, 1920],
    imageSizes: [128, 256, 384],
    qualities: [75],
    // Resized copies are kept for a week; replacing a photo in the CMS gives it a new file URL anyway.
    minimumCacheTTL: 604800,
  },
};

export default nextConfig;
