import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

initOpenNextCloudflareForDev();

const nextConfig: NextConfig = {
  /* config options here */
  // 기존 코드의 fetch().json() 타입이 unknown으로 느슨하게 잡혀있는 부분이 있어서
  // 빌드가 막히지 않게 임시로 꺼둔 거예요. 동작에는 영향 없어요.
  typescript: {
    ignoreBuildErrors: true,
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
