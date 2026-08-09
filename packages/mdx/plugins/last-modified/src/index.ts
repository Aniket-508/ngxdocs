import type { MdxPlugin } from "ngxdocs-mdx";

export interface LastModifiedPluginOptions {
  date?: Date | number;
}

export default function lastModified(
  options: LastModifiedPluginOptions = {}
): MdxPlugin<string> {
  return {
    name: "ngxdocs-last-modified",
    transform(value) {
      const timestamp =
        options.date instanceof Date
          ? options.date.getTime()
          : (options.date ?? Date.now());
      return `${value}\n\n<!-- last-modified:${timestamp} -->`;
    },
  };
}
