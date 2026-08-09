import { compileMdxRuntime } from "ngxdocs-mdx";
import type { NgxdocsMdxConfig } from "ngxdocs-mdx";

export interface MdxPluginOptions {
  configPath?: string;
  outDir?: string;
  include?: string[];
  exclude?: string[];
  mdx?: NgxdocsMdxConfig;
}

export function macroFilter(
  root: string,
  options: Pick<MdxPluginOptions, "include" | "exclude">
): RegExp {
  const include = options.include?.length ? options.include.join("|") : "mdx?";
  return new RegExp(
    `^${root.replaceAll(/[.*+?^${}()|[\\]\\]/g, String.raw`\$&`)}.*(?:${include})$`
  );
}

export function createMdxPlugin(options: MdxPluginOptions = {}) {
  return {
    async compile(source: string) {
      return compileMdxRuntime(source, options.mdx);
    },
    name: "ngxdocs-mdx",
    async setup(build: {
      onLoad?(
        options: unknown,
        callback: (args: { path: string }) => Promise<unknown>
      ): void;
    }) {
      build.onLoad?.({ filter: /\.mdx?$/ }, async ({ path }) => ({
        loader: "js",
        path,
      }));
    },
  };
}
