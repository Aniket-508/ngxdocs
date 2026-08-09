import { generateMdxSourceConfig } from "ngxdocs-mdx";

export function runMdxCli(args: readonly string[] = []): string {
  const contentDir = args
    .find((value) => value.startsWith("--content="))
    ?.slice(10);
  return generateMdxSourceConfig({ contentDir });
}
