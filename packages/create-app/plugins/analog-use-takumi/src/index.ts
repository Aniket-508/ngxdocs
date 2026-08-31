import type { TemplatePlugin } from "create-ngxdocs-app";

/** Add Takumi for server-rendered Open Graph images in an Analog server route. */
export function analogUseTakumi(): TemplatePlugin {
  return {
    name: "takumi",
    packageJson(packageJson) {
      return {
        ...packageJson,
        dependencies: { ...packageJson.dependencies, "takumi-js": "latest" },
      };
    },
    readme(content) {
      return `${content}\n\n## Open Graph images\n\nTakumi is installed for image responses from Analog server routes.\n`;
    },
  };
}
