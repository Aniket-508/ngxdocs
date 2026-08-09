import { writeFile } from "node:fs/promises";
import { join } from "node:path";

import type { TemplatePlugin } from "create-ngxdocs-app";

const config = `import angular from "angular-eslint";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist/**", ".analog/**"] },
  ...angular.configs.tsRecommended,
);
`;

export function eslint(): TemplatePlugin {
  return {
    async afterWrite() {
      await writeFile(join(this.dest, "eslint.config.mjs"), config);
      this.log("Configured ESLint");
    },
    name: "eslint",
    packageJson(packageJson) {
      return {
        ...packageJson,
        devDependencies: {
          ...packageJson.devDependencies,
          "angular-eslint": "latest",
          eslint: "latest",
          "typescript-eslint": "latest",
        },
        scripts: { ...packageJson.scripts, lint: "eslint ." },
      };
    },
  };
}
