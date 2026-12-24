import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  turbopack: { root: import.meta.dirname },
  // 배포마다 달라지는 이름. 끊겨도 열리게 보관한 화면(public/sw.js)을 새것으로 바꾸는 데 쓴다.
  env: { BUILD: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) || process.env.VERCEL_DEPLOYMENT_ID || String(Date.now()) },
  headers: async () => [{ source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] }],
};
export default config;
