import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    qualities: [75],
    remotePatterns: [
      // Placeholder photos for the Step 1–4 previews only.
      new URL("https://picsum.photos/seed/**"),
      // Uploaded photos and video posters (Step 6).
      new URL("https://res.cloudinary.com/**"),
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
