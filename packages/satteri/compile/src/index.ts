import { compileSatteriMarkdown } from "@ngxdocs/satteri";
import type { CompileSatteriOptions } from "@ngxdocs/satteri";
export type DocumentFormat = "md" | "mdx";
export type OutputFormat = "program" | "function-body";
export interface CompileMdxOptions extends CompileSatteriOptions {
  source: string;
  filePath?: string;
  outputFormat?: OutputFormat;
}
export async function compileMdx(options: CompileMdxOptions) {
  const result = await compileSatteriMarkdown(options.source, options);
  return {
    ...result,
    code: `export default ${JSON.stringify(result.html)};`,
    map: undefined,
  };
}
