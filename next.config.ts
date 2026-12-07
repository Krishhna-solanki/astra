import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    qualities: [75],
    remotePatterns: [
      // Placeholder photos for the Step 1–4 previews only.
      // Replaced by Cloudinary (res.cloudinary.com) in Step 6.
      new URL("https://picsum.photos/seed/**"),
      // Thumbnails for embedded YouTube videos (loaded only as images).
      new URL("https://i.ytimg.com/vi/**"),
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
