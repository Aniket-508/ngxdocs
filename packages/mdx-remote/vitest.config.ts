import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@ngxdocs/local-content": fileURLToPath(
        new URL("../local-content/src/index.ts", import.meta.url)
      ),
      "@ngxdocs/local-md": fileURLToPath(
        new URL("../local-md/src/index.ts", import.meta.url)
      ),
      "@ngxdocs/mdx-remote": fileURLToPath(
        new URL("src/index.ts", import.meta.url)
      ),
      "ngxdocs-core": fileURLToPath(
        new URL("../core/src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx": fileURLToPath(
        new URL("../mdx/src/index.ts", import.meta.url)
      ),
    },
  },
  test: {
    environment: "node",
    include: ["packages/mdx-remote/src/**/*.spec.ts"],
  },
});
