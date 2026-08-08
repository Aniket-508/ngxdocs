import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["packages/create-app-versions/src/**/*.spec.ts"],
  },
});
