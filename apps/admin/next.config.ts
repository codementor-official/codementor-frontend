import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Ảnh bìa nằm ở S3; cho trình tối ưu ảnh đọc để không tải bản gốc vào ô thumbnail.
    remotePatterns: [{ protocol: "https", hostname: "**.amazonaws.com" }],
  },
  transpilePackages: [
    "@codementor/api-client",
    "@codementor/auth",
    "@codementor/types",
    "@codementor/ui",
  ],
};

export default nextConfig;
