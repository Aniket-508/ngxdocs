import { resolve } from "node:path";

import { virtualDataPlugin } from "@ngxdocs/vite-data";
import type { VirtualDataId } from "@ngxdocs/vite-data";
import type { Plugin } from "vite";

import {
  agentManifestPlugin,
  brokenLinksPlugin,
  headersPlugin,
  llmsTxtPlugin,
  optimizeImagesPlugin,
  redirectsPlugin,
  robotsTxtPlugin,
  rssPlugin,
  sitemapPlugin,
} from "./build-plugins.ts";
import type {
  AgentManifestOptions,
  BrokenLinksOptions,
  HeadersOptions,
  ImageOptimizationOptions,
  LlmsTxtOptions,
  RedirectsOptions,
  RobotsTxtOptions,
  RssOptions,
  SitemapOptions,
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
  sitemap?:
    | false
    | Omit<Partial<SitemapOptions>, "contentDir" | "distDir" | "siteUrl">;
  llmsTxt?:
    | false
    | Omit<
        Partial<LlmsTxtOptions>,
        "contentDir" | "distDir" | "siteUrl" | "siteName"
      >;
  brokenLinks?: false | Omit<Partial<BrokenLinksOptions>, "distDir">;
  robotsTxt?: false | Omit<Partial<RobotsTxtOptions>, "distDir" | "siteUrl">;
  rss?:
    | false
    | Omit<
        Partial<RssOptions>,
        "contentDir" | "distDir" | "siteUrl" | "siteName"
      >;
  headers?: false | Omit<Partial<HeadersOptions>, "distDir">;
  redirects?: false | Omit<RedirectsOptions, "distDir">;
  agentManifest?:
    | false
    | Omit<
        Partial<AgentManifestOptions>,
        "siteUrl" | "siteName" | "contentDir" | "distDir"
      >;
  images?:
    | false
    | (Omit<Partial<ImageOptimizationOptions>, "distDir"> & {
        sourceDir: string;
      });
}

export function ngxdocsVitePlugin(options: NgxdocsPluginOptions): Plugin[] {
  const plugins: Plugin[] = [];
  if (options.manifest !== false) {
    plugins.push(
      virtualDataPlugin([
        createDocsManifestDefinition({
          contentDir: options.contentDir,
          defaultLocale: options.defaultLocale,
          locales: options.locales,
          moduleId: options.manifest?.moduleId,
          packageJsonPath:
            options.packageJsonPath ??
            resolve(options.contentDir, "../../../package.json"),
        }),
      ])
    );
  }
  if (options.sitemap !== false) {
    plugins.push(
      sitemapPlugin({
        contentDir: options.contentDir,
        defaultLocale: options.defaultLocale,
        distDir: options.distDir,
        locales: options.locales,
        siteUrl: options.siteUrl,
        ...options.sitemap,
      })
    );
  }
  if (options.llmsTxt !== false) {
    plugins.push(
      llmsTxtPlugin({
        contentDir: options.contentDir,
        distDir: options.distDir,
        siteName: options.siteName,
        siteUrl: options.siteUrl,
        skipLocales: options.skipLlmsLocales,
        ...options.llmsTxt,
      })
    );
  }
  if (options.robotsTxt !== false) {
    plugins.push(
      robotsTxtPlugin({
        distDir: options.distDir,
        siteUrl: options.siteUrl,
        ...options.robotsTxt,
      })
    );
  }
  if (options.rss !== false && options.rss !== undefined) {
    plugins.push(
      rssPlugin({
        contentDir: options.contentDir,
        defaultLocale: options.defaultLocale,
        distDir: options.distDir,
        locales: options.locales,
        siteDescription: `${options.siteName} documentation updates`,
        siteName: options.siteName,
        siteUrl: options.siteUrl,
        ...options.rss,
      })
    );
  }
  if (options.brokenLinks !== false) {
    plugins.push(
      brokenLinksPlugin({ distDir: options.distDir, ...options.brokenLinks })
    );
  }
  if (options.headers !== false && options.headers !== undefined) {
    plugins.push(
      headersPlugin({ distDir: options.distDir, ...options.headers })
    );
  }
  if (options.redirects !== false && options.redirects !== undefined) {
    plugins.push(
      redirectsPlugin({ distDir: options.distDir, ...options.redirects })
    );
  }
  if (options.agentManifest !== false && options.agentManifest !== undefined) {
    plugins.push(
      agentManifestPlugin({
        contentDir: options.contentDir,
        defaultLocale: options.defaultLocale,
        distDir: options.distDir,
        locales: options.locales,
        siteName: options.siteName,
        siteUrl: options.siteUrl,
        ...options.agentManifest,
      })
    );
  }
  if (options.images !== false && options.images !== undefined) {
    plugins.push(
      optimizeImagesPlugin({ distDir: options.distDir, ...options.images })
    );
  }
  return plugins;
}

export const ngxdocs = ngxdocsVitePlugin;
