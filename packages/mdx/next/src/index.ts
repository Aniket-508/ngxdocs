import { fumadocsMdx, postInstall as vitePostInstall } from "ngxdocs-mdx/vite";
import type { PluginOptions } from "ngxdocs-mdx/vite";
import type { Plugin } from "vite";

export interface CreateMDXOptions extends PluginOptions {
  extensions?: string[];
}

export function createMDX(options: CreateMDXOptions = {}) {
  return <T extends Record<string, unknown>>(
    config: T
  ): T & { ngxdocsMdx: Plugin[] } => ({
    ...config,
    ngxdocsMdx: fumadocsMdx(options),
  });
}

export async function postInstall(
  options: CreateMDXOptions = {}
): Promise<string> {
  return vitePostInstall(options);
}
