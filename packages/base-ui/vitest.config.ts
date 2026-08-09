import { fileURLToPath } from "node:url";

import angular from "@analogjs/vite-plugin-angular";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    angular({
      tsconfig: fileURLToPath(new URL("tsconfig.lib.json", import.meta.url)),
    }),
  ],
  resolve: {
    alias: {
      "ngxdocs-core": fileURLToPath(
        new URL("../core/src/index.ts", import.meta.url)
      ),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    include: ["packages/base-ui/src/**/*.spec.ts"],
    setupFiles: ["packages/base-ui/src/test-setup.ts"],
  },
});
