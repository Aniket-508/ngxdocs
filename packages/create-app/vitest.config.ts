import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "create-ngxdocs-versions": fileURLToPath(
        new URL("../create-app-versions/src/index.ts", import.meta.url)
      ),
    },
  },
  test: {
    environment: "node",
    include: ["packages/create-app/src/**/*.spec.ts"],
  },
});
