import type { MdxPlugin } from "ngxdocs-mdx";

export interface IndexFilePluginOptions {
  index?: string;
}
export interface IndexFilePlugin extends MdxPlugin<string> {
  readonly index: string;
}

export default function indexFile(
  options: IndexFilePluginOptions = {}
): IndexFilePlugin {
  const index = options.index ?? "index";
  return { index, name: "ngxdocs-index-file", transform: (value) => value };
}
