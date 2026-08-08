import type { Plugin } from "vite";
import { fumadocsMdx, postInstall as vitePostInstall, type PluginOptions } from "ngxdocs-mdx/vite";

export interface CreateMDXOptions extends PluginOptions {
  extensions?: string[];
}

export function createMDX(options: CreateMDXOptions = {}) {
  return <T extends Record<string, unknown>>(config: T): T & { ngxdocsMdx: Plugin[] } => ({
    ...config,
    ngxdocsMdx: fumadocsMdx(options),
  });
}

export async function postInstall(options: CreateMDXOptions = {}): Promise<string> {
  return vitePostInstall(options);
}
