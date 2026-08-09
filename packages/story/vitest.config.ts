import { resolve } from "node:path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@ngxdocs/story": resolve(import.meta.dirname, "src/index.ts"),
      "@ngxdocs/story/i18n": resolve(import.meta.dirname, "i18n/src/index.ts"),
      "@ngxdocs/story/next": resolve(import.meta.dirname, "next/src/index.ts"),
      "@ngxdocs/story/next/client": resolve(
        import.meta.dirname,
        "next/client/src/index.ts"
      ),
      "@ngxdocs/story/vite": resolve(import.meta.dirname, "vite/src/index.ts"),
      "@ngxdocs/story/vite/client": resolve(
        import.meta.dirname,
        "vite/client/src/index.ts"
      ),
      "@ngxdocs/story/webpack/story": resolve(
        import.meta.dirname,
        "webpack/story/src/index.ts"
      ),
    },
  },
  test: {
    environment: "node",
    include: ["packages/story/src/**/*.spec.ts"],
    setupFiles: ["packages/story/src/test-setup.ts"],
  },
});
