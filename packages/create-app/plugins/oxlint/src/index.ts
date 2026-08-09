import { writeFile } from "node:fs/promises";
import { join } from "node:path";

import type { TemplatePlugin } from "create-ngxdocs-app";

export function oxlint(): TemplatePlugin {
  return {
    async afterWrite() {
      await writeFile(
        join(this.dest, ".oxlintrc.json"),
        `${JSON.stringify({ $schema: "./node_modules/oxlint/configuration_schema.json", ignorePatterns: ["node_modules/", "dist/", ".analog/"], plugins: ["typescript", "import"] }, null, 2)}\n`
      );
      this.log("Configured Oxlint");
    },
    name: "oxlint",
    packageJson(packageJson) {
      return {
        ...packageJson,
        devDependencies: { ...packageJson.devDependencies, oxlint: "latest" },
        scripts: { ...packageJson.scripts, lint: "oxlint" },
      };
    },
  };
}
