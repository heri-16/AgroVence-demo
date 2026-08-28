import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: ["radix-ui", "recharts", "date-fns", "lucide-react"],
  },
};

export default nextConfig;
