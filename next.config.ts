import type { NextConfig } from "next";

// 서버 없이 도는 정적 사이트로 내보낸다 (out/). Cloudflare Worker 가 이 폴더를 그대로 서빙한다.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;
