import { defineSatteriTransform } from "@ngxdocs/satteri";

export interface RemarkAutoTypeTableOptions {
  component?: string;
}
export function remarkAutoTypeTable(options: RemarkAutoTypeTableOptions = {}) {
  return defineSatteriTransform("remark-auto-type-table", (value) =>
    value.replaceAll(
      /<AutoTypeTable\s+type="([^"]+)"\s*\/>/g,
      `<${options.component ?? "ngxdocs-auto-type-table"} type="$1" />`
    )
  );
}
