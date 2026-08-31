import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      // Keep subpaths before package-root aliases because Vite resolves
      // String aliases in insertion order.
      "@ngxdocs/local-content/dev/vite": fileURLToPath(
        new URL("../local-content/dev/vite/src/index.ts", import.meta.url)
      ),
      "@ngxdocs/local-content/dev/ws/angular": fileURLToPath(
        new URL("../local-content/dev/ws/angular/src/index.ts", import.meta.url)
      ),
      "@ngxdocs/local-content/dev/ws": fileURLToPath(
        new URL("../local-content/dev/ws/src/index.ts", import.meta.url)
      ),
      "@ngxdocs/local-content": fileURLToPath(
        new URL("../local-content/src/index.ts", import.meta.url)
      ),
      "@ngxdocs/local-md/client": fileURLToPath(
        new URL("client/src/index.ts", import.meta.url)
      ),
      "@ngxdocs/local-md/dev/angular-client": fileURLToPath(
        new URL("dev/angular-client/src/index.ts", import.meta.url)
      ),
      "@ngxdocs/local-md/dev/vite": fileURLToPath(
        new URL("dev/vite/src/index.ts", import.meta.url)
      ),
      "@ngxdocs/local-md/dev/ws": fileURLToPath(
        new URL("dev/ws/src/index.ts", import.meta.url)
      ),
      "@ngxdocs/local-md/js/executor": fileURLToPath(
        new URL("js/executor/src/index.ts", import.meta.url)
      ),
      "@ngxdocs/local-md/js/executor-native": fileURLToPath(
        new URL("js/executor-native/src/index.ts", import.meta.url)
      ),
      "@ngxdocs/local-md/js/executor-virtual": fileURLToPath(
        new URL("js/executor-virtual/src/index.ts", import.meta.url)
      ),
      "@ngxdocs/local-md": fileURLToPath(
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
    include: ["packages/local-md/src/**/*.spec.ts"],
  },
});
