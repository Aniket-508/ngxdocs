import { defineSatteriTransform } from "@ngxdocs/satteri";
export interface RemarkImageOptions {
  lazy?: boolean;
}
export function parseSrc(src: string) {
  return { src, query: new URLSearchParams(src.split("?")[1] ?? "") };
}
export function getImageSize(src: string) {
  const parsed = parseSrc(src);
  return {
    width: Number(parsed.query.get("width")) || undefined,
    height: Number(parsed.query.get("height")) || undefined,
  };
}
export function remarkImage(options: RemarkImageOptions = {}) {
  return defineSatteriTransform("remark-image", (value) =>
    options.lazy === false
      ? value
      : value.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '![$1]($2 "loading=lazy")'),
  );
}
