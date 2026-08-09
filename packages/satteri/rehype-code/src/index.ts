import { defineSatteriTransform } from "@ngxdocs/satteri";

export interface RehypeCodeOptions {
  copyButton?: boolean;
}
export function rehypeCode(_options: RehypeCodeOptions = {}) {
  return defineSatteriTransform(
    "rehype-code",
    (html) => html.replaceAll(/<pre><code/g, "<pre data-code-block><code"),
    "post"
  );
}
