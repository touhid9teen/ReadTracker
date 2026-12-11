import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // This app serves API Route Handlers only; the extension owns the UI.
  output: "standalone",
  outputFileTracingRoot: path.join(process.cwd(), "../.."),
};

export default nextConfig;
