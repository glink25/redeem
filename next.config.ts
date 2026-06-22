import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  // 工作区有多个 lockfile，显式指定根目录以消除推断警告。
  turbopack: { root: __dirname },
};

export default nextConfig;
