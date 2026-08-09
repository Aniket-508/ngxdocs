import { writeFile } from "node:fs/promises";
import { join } from "node:path";

import type { TemplatePlugin } from "create-ngxdocs-app";

export function biome(): TemplatePlugin {
  return {
    async afterWrite() {
      await writeFile(
        join(this.dest, "biome.json"),
        `${JSON.stringify({ $schema: "https://biomejs.dev/schemas/2.0.0/schema.json", files: { includes: ["**", "!dist", "!.analog"] } }, null, 2)}\n`
      );
      this.log("Configured Biome");
    },
    name: "biome",
    packageJson(packageJson) {
      return {
        ...packageJson,
        devDependencies: {
          ...packageJson.devDependencies,
          "@biomejs/biome": "latest",
        },
        scripts: {
          ...packageJson.scripts,
          format: "biome format --write .",
          lint: "biome check .",
        },
      };
    },
  };
}
