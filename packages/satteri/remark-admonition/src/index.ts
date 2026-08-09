import { defineSatteriTransform } from "@ngxdocs/satteri";

export interface RemarkAdmonitionOptions {
  tag?: string;
}
export function remarkAdmonition(_options: RemarkAdmonitionOptions = {}) {
  return defineSatteriTransform("remark-admonition");
}
