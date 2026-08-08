import { resolve } from "node:path";
import { virtualDataPlugin, type VirtualDataId } from "@ngxdocs/vite-data";
import type { Plugin } from "vite";
import {
  brokenLinksPlugin,
  llmsTxtPlugin,
  sitemapPlugin,
  type BrokenLinksOptions,
  type LlmsTxtOptions,
  type SitemapOptions,
} from "./build-plugins.ts";
import { createDocsManifestDefinition } from "./manifest.ts";

export * from "./build-plugins.ts";
export * from "./config.ts";
export * from "./manifest.ts";

export interface NgxdocsPluginOptions {
  contentDir: string;
  distDir: string;
  siteUrl: string;
  siteName: string;
  packageJsonPath?: string;
  locales?: readonly string[];
  defaultLocale?: string;
  skipLlmsLocales?: readonly string[];
  manifest?: false | { moduleId?: VirtualDataId };
  sitemap?: false | Omit<Partial<SitemapOptions>, "contentDir" | "distDir" | "siteUrl">;
  llmsTxt?:
    | false
    | Omit<Partial<LlmsTxtOptions>, "contentDir" | "distDir" | "siteUrl" | "siteName">;
  brokenLinks?: false | Omit<Partial<BrokenLinksOptions>, "distDir">;
}

export function ngxdocsVitePlugin(options: NgxdocsPluginOptions): Plugin[] {
  const plugins: Plugin[] = [];
  if (options.manifest !== false) {
    plugins.push(
      virtualDataPlugin([
        createDocsManifestDefinition({
          contentDir: options.contentDir,
          packageJsonPath:
            options.packageJsonPath ?? resolve(options.contentDir, "../../../package.json"),
          moduleId: options.manifest?.moduleId,
          locales: options.locales,
          defaultLocale: options.defaultLocale,
        }),
      ]),
    );
  }
  if (options.sitemap !== false) {
    plugins.push(
      sitemapPlugin({
        siteUrl: options.siteUrl,
        contentDir: options.contentDir,
        distDir: options.distDir,
        locales: options.locales,
        defaultLocale: options.defaultLocale,
        ...options.sitemap,
      }),
    );
  }
  if (options.llmsTxt !== false) {
    plugins.push(
      llmsTxtPlugin({
        siteUrl: options.siteUrl,
        siteName: options.siteName,
        contentDir: options.contentDir,
        distDir: options.distDir,
        skipLocales: options.skipLlmsLocales,
        ...options.llmsTxt,
      }),
    );
  }
  if (options.brokenLinks !== false) {
    plugins.push(brokenLinksPlugin({ distDir: options.distDir, ...options.brokenLinks }));
  }
  return plugins;
}

export const ngxdocs = ngxdocsVitePlugin;
