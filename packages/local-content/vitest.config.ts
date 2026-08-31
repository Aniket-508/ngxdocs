import { resolve } from "node:path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      // Vite resolves string aliases in insertion order, so subpaths must
      // Precede the package-root alias.
      "@ngxdocs/local-content/dev/ws/angular": resolve(
        import.meta.dirname,
        "dev/ws/angular/src/index.ts"
      ),
      "@ngxdocs/local-content/dev/ws/server": resolve(
        import.meta.dirname,
        "dev/ws/server/src/index.ts"
      ),
      "@ngxdocs/local-content/dev/ws": resolve(
        import.meta.dirname,
        "dev/ws/src/index.ts"
      ),
      "@ngxdocs/local-content": resolve(import.meta.dirname, "src/index.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["packages/local-content/{src,dev}/**/*.spec.ts"],
  },
});
