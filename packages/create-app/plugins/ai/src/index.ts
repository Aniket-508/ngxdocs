import { writeFile } from "node:fs/promises";
import { join } from "node:path";

import type { TemplatePlugin } from "create-ngxdocs-app";

const envKey = {
  inkeep: "INKEEP_API_KEY",
  llmgateway: "LLM_GATEWAY_API_KEY",
  openrouter: "OPENROUTER_API_KEY",
} as const;

export function ai(provider: keyof typeof envKey): TemplatePlugin {
  return {
    async afterWrite() {
      await writeFile(join(this.dest, ".env.local"), `${envKey[provider]}=\n`);
      await writeFile(
        join(this.appDir, "app", "ai-search.config.ts"),
        `export const aiSearchProvider = ${JSON.stringify(provider)} as const;\n`
      );
      this.log(`Configured ${provider} AI search`);
    },
    name: `ai-${provider}`,
    packageJson(packageJson) {
      return {
        ...packageJson,
        dependencies: { ...packageJson.dependencies, ai: "latest" },
      };
    },
    readme(content) {
      return `${content}\n\n## AI search\n\nThe ${provider} provider is configured for an Angular AI search panel.\n`;
    },
  };
}
