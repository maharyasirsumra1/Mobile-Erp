import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output is only for the Electron desktop build. On Vercel it
  // breaks the deployment (missing .next/next-server.js.nft.json), so let
  // Vercel use its normal Next.js output there.
  output: process.env.VERCEL ? undefined : "standalone",
  // Electron loads the dev server from 127.0.0.1. Next.js requires
  // explicit hostnames here; a wildcard does not allow these requests.
  allowedDevOrigins: ['127.0.0.1', 'localhost'],
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  compress: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  experimental: {
    optimizePackageImports: [
      'lucide-react',
      'recharts',
      'date-fns',
      'framer-motion',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-select',
      '@radix-ui/react-tabs',
      '@radix-ui/react-scroll-area',
      '@radix-ui/react-popover',
    ],
  },
};

export default nextConfig;
