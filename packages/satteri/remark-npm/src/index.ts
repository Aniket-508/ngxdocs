import { defineSatteriTransform } from "@ngxdocs/satteri";

export interface RemarkNpmOptions {
  packageManagers?: string[];
}
export function remarkNpm(_options: RemarkNpmOptions = {}) {
  return defineSatteriTransform("remark-npm", (value) =>
    value.replaceAll(
      /```npm\n([^\n]+)\n```/g,
      (_match, command: string) =>
        `\`\`\`bash\nnpm ${command}\n\`\`\`\n\n\`\`\`bash\npnpm ${command}\n\`\`\``
    )
  );
}
