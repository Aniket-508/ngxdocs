import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
import angular from "@analogjs/vite-plugin-angular";

export default defineConfig({
  plugins: [
    angular({
      tsconfig: fileURLToPath(new URL("./tsconfig.lib.json", import.meta.url)),
    }),
  ],
  resolve: {
    alias: {
      "ngxdocs-core": fileURLToPath(new URL("../core/src/index.ts", import.meta.url)),
      "ngxdocs-search": fileURLToPath(new URL("../search/src/index.ts", import.meta.url)),
    },
  },
  test: {
    globals: true,
    environment: "node",
    setupFiles: ["packages/content/src/test-setup.ts"],
    include: ["packages/content/src/**/*.spec.ts"],
  },
});
