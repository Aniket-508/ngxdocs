import { defineSatteriTransform } from "@ngxdocs/satteri";

export interface RemarkIncludeOptions {
  cwd?: string;
}
export function remarkInclude(_options: RemarkIncludeOptions = {}) {
  return defineSatteriTransform("remark-include", (value, context) =>
    value.replaceAll(/!include\s+([^\s]+)/g, (_match, file: string) => {
      context.dependencies.add(file);
      return `<!-- include:${file} -->`;
    })
  );
}
