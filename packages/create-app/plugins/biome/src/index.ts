import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { TemplatePlugin } from "create-ngxdocs-app";

export function biome(): TemplatePlugin {
  return {
    name: "biome",
    packageJson(packageJson) {
      return {
        ...packageJson,
        scripts: {
          ...packageJson.scripts,
          lint: "biome check .",
          format: "biome format --write .",
        },
        devDependencies: { ...packageJson.devDependencies, "@biomejs/biome": "latest" },
      };
    },
    async afterWrite() {
      await writeFile(
        join(this.dest, "biome.json"),
        `${JSON.stringify({ $schema: "https://biomejs.dev/schemas/2.0.0/schema.json", files: { includes: ["**", "!dist", "!.analog"] } }, null, 2)}\n`,
      );
      this.log("Configured Biome");
    },
  };
}
