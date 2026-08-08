import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "jsdom",
    include: ["packages/schema-form/src/**/*.spec.ts"],
    setupFiles: ["packages/schema-form/src/test-setup.ts"],
  },
});
