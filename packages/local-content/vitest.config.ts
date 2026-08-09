import { resolve } from "node:path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@ngxdocs/local-content": resolve(import.meta.dirname, "src/index.ts"),
      "@ngxdocs/local-content/dev/ws": resolve(
        import.meta.dirname,
        "dev/ws/src/index.ts"
      ),
      "@ngxdocs/local-content/dev/ws/react": resolve(
        import.meta.dirname,
        "dev/ws/react/src/index.ts"
      ),
      "@ngxdocs/local-content/dev/ws/server": resolve(
        import.meta.dirname,
        "dev/ws/server/src/index.ts"
      ),
    },
  },
  test: {
    environment: "node",
    include: ["packages/local-content/{src,dev}/**/*.spec.ts"],
  },
});
