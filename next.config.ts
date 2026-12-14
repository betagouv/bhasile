import { withSentryConfig } from "@sentry/nextjs/config";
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
  agentRules: false,
  experimental: {
    agentUpgrade: false,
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
};

export default shouldConfigureSentry
  ? withSentryConfig(nextConfig, {
      org: "betagouv",
      project: "bhasile",
      sentryUrl: "https://sentry.incubateur.net/",
      silent: !process.env.CI,
      bundleSizeOptimizations: {
        excludeDebugStatements: true,
      },
      errorHandler: (error) => console.warn(error),
    })
  : nextConfig;
