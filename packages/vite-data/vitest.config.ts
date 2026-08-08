import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["packages/vite-data/src/**/*.spec.ts"],
  },
});
