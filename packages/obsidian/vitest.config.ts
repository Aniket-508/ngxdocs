import { resolve } from "node:path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      // Keep subpaths before package-root aliases because Vite resolves
      // String aliases in insertion order.
      "@ngxdocs/local-content/dev/vite": resolve(
        import.meta.dirname,
        "../local-content/dev/vite/src/index.ts"
      ),
      "@ngxdocs/local-content/dev/ws": resolve(
        import.meta.dirname,
        "../local-content/dev/ws/src/index.ts"
      ),
      "@ngxdocs/local-content": resolve(
        import.meta.dirname,
        "../local-content/src/index.ts"
      ),
      "ngxdocs-obsidian/client": resolve(
        import.meta.dirname,
        "client/src/index.ts"
      ),
      "ngxdocs-obsidian/dev/vite": resolve(
        import.meta.dirname,
        "dev/vite/src/index.ts"
      ),
      "ngxdocs-obsidian/dev/ws": resolve(
        import.meta.dirname,
        "dev/ws/src/index.ts"
      ),
      "ngxdocs-obsidian/ui": resolve(import.meta.dirname, "ui/src/index.ts"),
      "ngxdocs-obsidian": resolve(import.meta.dirname, "src/index.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["packages/obsidian/src/**/*.spec.ts"],
  },
});
