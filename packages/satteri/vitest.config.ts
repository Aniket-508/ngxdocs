import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@ngxdocs/satteri": fileURLToPath(
        new URL("src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx": fileURLToPath(
        new URL("../mdx/src/index.ts", import.meta.url)
      ),
    },
  },
  test: { environment: "node", include: ["packages/satteri/src/**/*.spec.ts"] },
});
