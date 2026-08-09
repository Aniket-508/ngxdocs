import { defineConfig } from "oxlint";

export default defineConfig({
  categories: {
    correctness: "error",
    pedantic: "off",
    perf: "warn",
    style: "warn",
    suspicious: "warn",
  },
  ignorePatterns: ["node_modules", "dist", ".nx", "*.d.ts"],
});
