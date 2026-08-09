import { resolve } from "node:path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@ngxdocs/shared": resolve(import.meta.dirname, "../shared/src/index.ts"),
      "@ngxdocs/vite-data": resolve(
        import.meta.dirname,
        "../vite-data/src/index.ts"
      ),
    },
  },
  test: {
    environment: "node",
    include: ["packages/vite/src/**/*.spec.ts"],
  },
});
