import { defineSatteriTransform } from "@ngxdocs/satteri";

export interface RehypeTocOptions {
  exportToc?: boolean;
}
export interface RehypeTocItemType {
  title: string;
  url: string;
  depth: number;
}
export function rehypeToc(_options: RehypeTocOptions = {}) {
  return defineSatteriTransform(
    "rehype-toc",
    (html, context) => {
      context.data["toc"] = [
        ...html.matchAll(/<h([1-6]) id="([^"]+)">([^<]+)/g),
      ].map((match) => ({
        depth: Number(match[1]),
        title: match[3],
        url: `#${match[2]}`,
      }));
      return html;
    },
    "post"
  );
}
