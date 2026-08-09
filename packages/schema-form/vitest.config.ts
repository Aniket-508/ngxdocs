import { fileURLToPath } from "node:url";

import angular from "@analogjs/vite-plugin-angular";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    angular({
      tsconfig: fileURLToPath(new URL("tsconfig.lib.json", import.meta.url)),
    }),
  ],
  test: {
    environment: "jsdom",
    globals: true,
    include: ["packages/schema-form/src/**/*.spec.ts"],
    setupFiles: ["packages/schema-form/src/test-setup.ts"],
  },
});
