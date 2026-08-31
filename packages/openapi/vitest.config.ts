import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      // Keep nested aliases before their parents and the package root.
      "@ngxdocs/api-docs": fileURLToPath(
        new URL("../api-docs/src/index.ts", import.meta.url)
      ),
      "ngxdocs-core": fileURLToPath(
        new URL("../core/src/index.ts", import.meta.url)
      ),
      "ngxdocs-openapi/i18n": fileURLToPath(
        new URL("i18n/src/index.ts", import.meta.url)
      ),
      "ngxdocs-openapi/playground/client": fileURLToPath(
        new URL("playground/client/src/index.ts", import.meta.url)
      ),
      "ngxdocs-openapi/requests/generators/all": fileURLToPath(
        new URL("requests/generators/all/src/index.ts", import.meta.url)
      ),
      "ngxdocs-openapi/requests/generators/csharp": fileURLToPath(
        new URL("requests/generators/csharp/src/index.ts", import.meta.url)
      ),
      "ngxdocs-openapi/requests/generators/curl": fileURLToPath(
        new URL("requests/generators/curl/src/index.ts", import.meta.url)
      ),
      "ngxdocs-openapi/requests/generators/go": fileURLToPath(
        new URL("requests/generators/go/src/index.ts", import.meta.url)
      ),
      "ngxdocs-openapi/requests/generators/java": fileURLToPath(
        new URL("requests/generators/java/src/index.ts", import.meta.url)
      ),
      "ngxdocs-openapi/requests/generators/javascript": fileURLToPath(
        new URL("requests/generators/javascript/src/index.ts", import.meta.url)
      ),
      "ngxdocs-openapi/requests/generators/python": fileURLToPath(
        new URL("requests/generators/python/src/index.ts", import.meta.url)
      ),
      "ngxdocs-openapi/requests/generators/rust": fileURLToPath(
        new URL("requests/generators/rust/src/index.ts", import.meta.url)
      ),
      "ngxdocs-openapi/requests/generators": fileURLToPath(
        new URL("requests/generators/src/index.ts", import.meta.url)
      ),
      "ngxdocs-openapi/scalar": fileURLToPath(
        new URL("scalar/src/index.ts", import.meta.url)
      ),
      "ngxdocs-openapi/server": fileURLToPath(
        new URL("server/src/index.ts", import.meta.url)
      ),
      "ngxdocs-openapi/ui/base": fileURLToPath(
        new URL("ui/base/src/index.ts", import.meta.url)
      ),
      "ngxdocs-openapi/ui/create-client": fileURLToPath(
        new URL("ui/create-client/src/index.ts", import.meta.url)
      ),
      "ngxdocs-openapi/ui": fileURLToPath(
        new URL("ui/src/index.ts", import.meta.url)
      ),
      "ngxdocs-openapi": fileURLToPath(
        new URL("src/index.ts", import.meta.url)
      ),
    },
  },
  test: {
    environment: "node",
    globals: true,
    include: ["packages/openapi/src/**/*.spec.ts"],
  },
});
