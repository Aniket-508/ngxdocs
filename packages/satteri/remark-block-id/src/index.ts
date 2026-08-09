import { defineSatteriTransform } from "@ngxdocs/satteri";

export interface RemarkBlockIdOptions {
  prefix?: string;
}
export function remarkBlockId(options: RemarkBlockIdOptions = {}) {
  return defineSatteriTransform("remark-block-id", (value) =>
    value.replaceAll(/^(.*)\s+\^([\w-]+)$/gm, `$1 {#${options.prefix ?? ""}$2}`)
  );
}
