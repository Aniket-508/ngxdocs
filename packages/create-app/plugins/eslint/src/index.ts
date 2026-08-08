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
    name: "eslint",
    packageJson(packageJson) {
      return {
        ...packageJson,
        scripts: { ...packageJson.scripts, lint: "eslint ." },
        devDependencies: {
          ...packageJson.devDependencies,
          eslint: "latest",
          "angular-eslint": "latest",
          "typescript-eslint": "latest",
        },
      };
    },
    async afterWrite() {
      await writeFile(join(this.dest, "eslint.config.mjs"), config);
      this.log("Configured ESLint");
    },
  };
}
