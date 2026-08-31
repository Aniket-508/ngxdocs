import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      // Keep subpaths before the package root because Vite resolves string
      // Aliases in insertion order.
      "@ngxdocs/api-docs/auto-anchor": fileURLToPath(
        new URL("auto-anchor/src/index.ts", import.meta.url)
      ),
      "@ngxdocs/api-docs": fileURLToPath(
        new URL("src/index.ts", import.meta.url)
      ),
    },
  },
  test: {
    environment: "node",
    globals: true,
    include: ["packages/api-docs/src/**/*.spec.ts"],
  },
});
