import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@ngxdocs/api-docs/auto-anchor": fileURLToPath(
        new URL("auto-anchor/src/index.ts", import.meta.url),
      ),
      "@ngxdocs/api-docs": fileURLToPath(new URL("src/index.ts", import.meta.url)),
    },
  },
  test: { globals: true, environment: "node", include: ["packages/api-docs/src/**/*.spec.ts"] },
});
