import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@ngxdocs/api-docs": fileURLToPath(
        new URL("../api-docs/src/index.ts", import.meta.url)
      ),
      "@ngxdocs/asyncapi": fileURLToPath(
        new URL("src/index.ts", import.meta.url)
      ),
      "ngxdocs-core": fileURLToPath(
        new URL("../core/src/index.ts", import.meta.url)
      ),
    },
  },
  test: {
    environment: "node",
    globals: true,
    include: ["packages/asyncapi/src/**/*.spec.ts"],
  },
});
