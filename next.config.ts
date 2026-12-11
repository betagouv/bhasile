import type { NextConfig } from "next";

import { DSFR_HEAD_STYLESHEET } from "./src/lib/dsfr/dsfrHeadStylesheet";

const shouldConfigureSentry =
  process.env.SENTRY_AUTH_TOKEN && process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  turbopack: {
    resolveExtensions: [".tsx", ".ts", ".jsx", ".js", ".json"],
    resolveAlias: {
      [DSFR_HEAD_STYLESHEET]: "./src/lib/dsfr/emptyDsfrHeadStylesheet.ts",
    },
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
    proxyClientMaxBodySize: "30mb",
  },
  output: "standalone",
  compress: true,
  productionBrowserSourceMaps: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: process.env.S3_URL!,
      },
    ],
  },
  ...(shouldConfigureSentry && {
    sentry: {
      org: "betagouv",
      project: "bhasile",
      sentryUrl: "https://sentry.incubateur.net/",
      silent: !process.env.CI,
      tunnelRoute: "/monitoring",
      bundleSizeOptimizations: {
        excludeDebugStatements: true,
      },
    },
  }),
};

export default nextConfig;
