import { defineSatteriTransform } from "@ngxdocs/satteri";

export interface StructureOptions {
  exportName?: string;
}
export interface StructuredData {
  headings: { depth: number; title: string }[];
  content: string;
}
export function remarkStructure(options: StructureOptions = {}) {
  return defineSatteriTransform("remark-structure", (value, context) => {
    context.data[options.exportName ?? "structuredData"] = {
      content: value,
      headings: [...value.matchAll(/^(#{1,6})\s+(.+)$/gm)].map((match) => ({
        depth: match[1].length,
        title: match[2],
      })),
    };
    return value;
  });
}
