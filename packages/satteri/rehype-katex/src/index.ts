import { defineSatteriTransform } from "@ngxdocs/satteri";

export interface RehypeKatexOptions {
  macros?: Record<string, string>;
}
export function rehypeKatex(_options: RehypeKatexOptions = {}) {
  return defineSatteriTransform(
    "rehype-katex",
    (html) => html.replaceAll(/\$([^$]+)\$/g, '<span class="katex">$1</span>'),
    "post"
  );
}
