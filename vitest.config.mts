import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["**/*.test.ts"],
          exclude: [
            "**/*.repository.test.ts",
            "tests/hooks/**",
            "**/tests/e2e/**",
            "**/node_modules/**",
          ],
        },
      },
      {
        extends: true,
        test: {
          name: "jsdom",
          environment: "jsdom",
          include: ["**/*.test.tsx", "tests/hooks/**/*.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "repository",
          environment: "node",
          include: ["**/*.repository.test.ts"],
        },
      },
    ],
    globals: true,
    env: {
      DOCS_BUCKET_NAME: process.env.DOCS_BUCKET_NAME,
      MESSAGERIE_ENABLED: "true",
      NEXT_PUBLIC_DOCUMENTS_FINANCIERS_OPEN_YEAR: "2025",
      NEXT_PUBLIC_INDICATEUR_FINANCIER_CUTOFF_YEAR_AUTORISEE: "2024",
      NEXT_PUBLIC_INDICATEUR_FINANCIER_CUTOFF_YEAR_SUBVENTIONNEE: "2024",
      NEXT_PUBLIC_AUTORISEE_OPEN_YEAR: "2025",
      NEXT_PUBLIC_SUBVENTIONNEE_OPEN_YEAR: "2024",
    },
    sequence: { shuffle: true },
    setupFiles: ["./setupTests.js"],
    exclude: ["**/tests/e2e/**", "**/node_modules/**"],
    testTimeout: 10000,
  },
});
