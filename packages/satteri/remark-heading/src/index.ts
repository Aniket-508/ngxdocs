import { defineSatteriTransform } from "@ngxdocs/satteri";

export interface RemarkHeadingOptions {
  exportHeadings?: boolean;
}
export function remarkHeading(_options: RemarkHeadingOptions = {}) {
  return defineSatteriTransform("remark-heading", (value, context) => {
    context.data["headings"] = [...value.matchAll(/^(#{1,6})\s+(.+)$/gm)].map(
      (match) => ({
        depth: match[1].length,
        title: match[2],
      })
    );
    return value;
  });
}
