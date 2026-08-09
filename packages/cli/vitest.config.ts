import { resolve } from "node:path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: [
      {
        find: "@ngxdocs/cli/config",
        replacement: resolve(import.meta.dirname, "config/src/index.ts"),
      },
      {
        find: "@ngxdocs/cli",
        replacement: resolve(import.meta.dirname, "src/index.ts"),
      },
    ],
  },
  test: {
    environment: "node",
    globals: true,
    include: ["packages/cli/src/**/*.spec.ts"],
  },
});
