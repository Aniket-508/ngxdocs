import { defineSatteriTransform } from "@ngxdocs/satteri";

export interface RemarkImageOptions {
  lazy?: boolean;
}
export function parseSrc(src: string) {
  return { query: new URLSearchParams(src.split("?")[1] ?? ""), src };
}
export function getImageSize(src: string) {
  const parsed = parseSrc(src);
  return {
    height: Number(parsed.query.get("height")) || undefined,
    width: Number(parsed.query.get("width")) || undefined,
  };
}
export function remarkImage(options: RemarkImageOptions = {}) {
  return defineSatteriTransform("remark-image", (value) =>
    options.lazy === false
      ? value
      : value.replaceAll(
          /!\[([^\]]*)\]\(([^)]+)\)/g,
          '![$1]($2 "loading=lazy")'
        )
  );
}
