import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { TemplatePlugin } from "create-ngxdocs-app";

export function oxlint(): TemplatePlugin {
  return {
    name: "oxlint",
    packageJson(packageJson) {
      return {
        ...packageJson,
        scripts: { ...packageJson.scripts, lint: "oxlint" },
        devDependencies: { ...packageJson.devDependencies, oxlint: "latest" },
      };
    },
    async afterWrite() {
      await writeFile(
        join(this.dest, ".oxlintrc.json"),
        `${JSON.stringify({ $schema: "./node_modules/oxlint/configuration_schema.json", plugins: ["typescript", "import"], ignorePatterns: ["node_modules/", "dist/", ".analog/"] }, null, 2)}\n`,
      );
      this.log("Configured Oxlint");
    },
  };
}
