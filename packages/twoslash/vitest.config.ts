import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["packages/twoslash/src/**/*.spec.ts"],
  },
});
