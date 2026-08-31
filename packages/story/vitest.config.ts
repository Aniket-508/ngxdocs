import { resolve } from "node:path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      // Keep nested aliases before their parents and the package root.
      "@ngxdocs/story/i18n": resolve(import.meta.dirname, "i18n/src/index.ts"),
      "@ngxdocs/story/analog/client": resolve(
        import.meta.dirname,
        "analog/client/src/index.ts"
      ),
      "@ngxdocs/story/analog": resolve(
        import.meta.dirname,
        "analog/src/index.ts"
      ),
      "@ngxdocs/story/vite/client": resolve(
        import.meta.dirname,
        "vite/client/src/index.ts"
      ),
      "@ngxdocs/story/vite": resolve(import.meta.dirname, "vite/src/index.ts"),
      "@ngxdocs/story": resolve(import.meta.dirname, "src/index.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["packages/story/src/**/*.spec.ts"],
    setupFiles: ["packages/story/src/test-setup.ts"],
  },
});
