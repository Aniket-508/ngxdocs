import { readFile } from "node:fs/promises";
import { basename, relative, resolve } from "node:path";

import {
  normalizePath,
  packageDependencyNames,
  readJson,
  walkFiles,
} from "@ngxdocs/shared";
import { defineVirtualData } from "@ngxdocs/vite-data";
import type { VirtualDataDefinition, VirtualDataId } from "@ngxdocs/vite-data";

export interface DocsManifestPage {
  route: string;
  source: string;
  title: string;
  description?: string;
}

export interface DocsManifest {
  pages: DocsManifestPage[];
  packages: string[];
}

export interface DocsManifestOptions {
  contentDir: string;
  packageJsonPath: string;
  moduleId?: VirtualDataId;
  locales?: readonly string[];
  defaultLocale?: string;
}

export function createDocsManifestDefinition(
  options: DocsManifestOptions
): VirtualDataDefinition<DocsManifest> {
  const contentDir = resolve(options.contentDir);
  const packageJsonPath = resolve(options.packageJsonPath);
  const locales = new Set(options.locales ?? []);
  const defaultLocale = options.defaultLocale ?? "en";

  return defineVirtualData({
    id: options.moduleId ?? "virtual:ngxdocs/docs-manifest",
    async load() {
      const files = await walkFiles(contentDir, { extensions: ["md", "mdx"] });
      const pages = await Promise.all(
        files.map(async (file): Promise<DocsManifestPage> => {
          const source = normalizePath(relative(contentDir, file));
          const raw = await readFile(file, "utf8");
          const attributes = parseFrontmatter(raw);
          return {
            route: routeForSource(source, locales, defaultLocale),
            source,
            title: attributes.title ?? basename(source).replace(/\.mdx?$/, ""),
            ...(attributes.description
              ? { description: attributes.description }
              : {}),
          };
        })
      );
      pages.sort((a, b) => a.route.localeCompare(b.route));

      const pkg = await readJson(packageJsonPath);
      const packages = [...packageDependencyNames(pkg)]
        .filter(
          (name) => name.startsWith("@ngxdocs/") || name.startsWith("ngxdocs-")
        )
        .sort();
      return { packages, pages };
    },
    watch: [contentDir, packageJsonPath],
  });
}

function routeForSource(
  source: string,
  locales: Set<string>,
  defaultLocale: string
): string {
  const parts = source.replace(/\.mdx?$/, "").split("/");
  if (parts.at(-1) === "index") {
    parts.pop();
  }
  const locale = locales.has(parts[0]) ? parts.shift() : undefined;
  const docsPath = `/docs/${parts.join("/")}`.replace(/\/$/, "");
  return locale && locale !== defaultLocale
    ? `/${locale}${docsPath}`
    : docsPath;
}

function parseFrontmatter(raw: string): {
  title?: string;
  description?: string;
} {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(raw);
  if (!match) {
    return {};
  }
  const out: { title?: string; description?: string } = {};
  for (const line of match[1].split(/\r?\n/)) {
    const value = /^(title|description):\s*(.+)$/.exec(line);
    if (!value) {
      continue;
    }
    out[value[1] as "title" | "description"] = value[2]
      .trim()
      .replaceAll(/^['"]|['"]$/g, "");
  }
  return out;
}
