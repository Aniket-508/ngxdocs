import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "ngxdocs-mdx": fileURLToPath(new URL("src/index.ts", import.meta.url)),
      "ngxdocs-mdx/bin": fileURLToPath(
        new URL("bin/src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx/bun": fileURLToPath(
        new URL("bun/src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx/config": fileURLToPath(
        new URL("config/src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx/macro": fileURLToPath(
        new URL("macro/src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx/next": fileURLToPath(
        new URL("next/src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx/node": fileURLToPath(
        new URL("node/src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx/node/_loader": fileURLToPath(
        new URL("node/_loader/src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx/node/loader": fileURLToPath(
        new URL("node/loader/src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx/plugins/index-file": fileURLToPath(
        new URL("plugins/index-file/src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx/plugins/json-schema": fileURLToPath(
        new URL("plugins/json-schema/src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx/plugins/last-modified": fileURLToPath(
        new URL("plugins/last-modified/src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx/rolldown": fileURLToPath(
        new URL("rolldown/src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx/runtime/browser": fileURLToPath(
        new URL("runtime/browser/src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx/runtime/dynamic": fileURLToPath(
        new URL("runtime/dynamic/src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx/runtime/macro": fileURLToPath(
        new URL("runtime/macro/src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx/runtime/server": fileURLToPath(
        new URL("runtime/server/src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx/runtime/types": fileURLToPath(
        new URL("runtime/types/src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx/vite": fileURLToPath(
        new URL("vite/src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx/webpack/macro": fileURLToPath(
        new URL("webpack/macro/src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx/webpack/mdx": fileURLToPath(
        new URL("webpack/mdx/src/index.ts", import.meta.url)
      ),
      "ngxdocs-mdx/webpack/meta": fileURLToPath(
        new URL("webpack/meta/src/index.ts", import.meta.url)
      ),
    },
  },
  test: {
    environment: "node",
    globals: true,
    include: ["packages/mdx/src/**/*.spec.ts"],
  },
});
