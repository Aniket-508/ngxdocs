import { defineSatteriTransform } from "@ngxdocs/satteri";

export interface RemarkMdxMermaidOptions {
  lang?: string;
}
export function remarkMdxMermaid(options: RemarkMdxMermaidOptions = {}) {
  return defineSatteriTransform("remark-mdx-mermaid", (value) =>
    value.replaceAll(
      new RegExp(`\`\`\`${options.lang ?? "mermaid"}([\\s\\S]*?)\`\`\``, "g"),
      "<div data-mermaid>$1</div>"
    )
  );
}
