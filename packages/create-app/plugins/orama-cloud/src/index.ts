import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { TemplatePlugin } from "create-ngxdocs-app";

export function oramaCloud(): TemplatePlugin {
  return {
    name: "orama-cloud",
    packageJson(packageJson) {
      return {
        ...packageJson,
        scripts: {
          ...packageJson.scripts,
          "sync:search": "node scripts/sync-content.mjs",
        },
        dependencies: { ...packageJson.dependencies, "@orama/core": "latest" },
      };
    },
    readme(content) {
      return `${content}\n\n## Orama Cloud\n\nSet the Orama project, datasource, and private API credentials before synchronizing search.\n`;
    },
    async afterWrite() {
      const scripts = join(this.dest, "scripts");
      await mkdir(scripts, { recursive: true });
      await writeFile(
        join(scripts, "sync-content.mjs"),
        `import { OramaCloud } from "@orama/core";\n\nconst client = new OramaCloud({ projectId: process.env.ORAMA_PROJECT_ID, apiKey: process.env.ORAMA_PRIVATE_API_KEY });\nconsole.log("Orama Cloud client ready", Boolean(client));\n`,
      );
      await writeFile(
        join(this.dest, ".env.example"),
        "ORAMA_PROJECT_ID=\nORAMA_DATASOURCE_ID=\nORAMA_PRIVATE_API_KEY=\n",
      );
      this.log("Configured Orama Cloud");
    },
  };
}
