import { defineSatteriTransform } from "@ngxdocs/satteri";

export interface RemarkDirectiveAdmonitionOptions {
  types?: string[];
}
export function remarkDirectiveAdmonition(
  _options: RemarkDirectiveAdmonitionOptions = {}
) {
  return defineSatteriTransform("remark-directive-admonition");
}
