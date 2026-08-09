import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { compileMdxRuntime } from "ngxdocs-mdx";
import type { NodeLoaderOptions } from "ngxdocs-mdx/node";

let options: NodeLoaderOptions = {};
export function initialize(value: NodeLoaderOptions = {}): void {
  options = value;
}
export async function load(
  url: string,
  _context: unknown,
  nextLoad: (url: string, context: unknown) => unknown
) {
  if (!/\.mdx?$/.test(url)) {
    return nextLoad(url, _context);
  }
  const document = await compileMdxRuntime(
    await readFile(fileURLToPath(url), "utf8"),
    options as never
  );
  return {
    format: "module",
    shortCircuit: true,
    source: `export default ${JSON.stringify(document)};`,
  };
}
