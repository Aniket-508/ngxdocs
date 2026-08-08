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
      "@ngxdocs/base-ui": fileURLToPath(new URL("../base-ui/src/index.ts", import.meta.url)),
      "ngxdocs-core": fileURLToPath(new URL("../core/src/index.ts", import.meta.url)),
      "ngxdocs-search": fileURLToPath(new URL("../search/src/index.ts", import.meta.url)),
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["packages/ui/src/test-setup.ts"],
    include: ["packages/ui/src/**/*.spec.ts"],
  },
});
