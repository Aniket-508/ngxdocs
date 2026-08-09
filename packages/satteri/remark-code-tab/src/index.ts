import { defineSatteriTransform } from "@ngxdocs/satteri";

export interface RemarkCodeTabOptions {
  group?: string;
}
export function remarkCodeTab(_options: RemarkCodeTabOptions = {}) {
  return defineSatteriTransform("remark-code-tab", (value) =>
    value.replaceAll(/```(\w+)\s+tab="([^"]+)"/g, '```$1 data-tab="$2"')
  );
}
