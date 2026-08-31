import { existsSync, readFileSync } from "node:fs";
import { resolve, sep } from "node:path";

import { frontmatter } from "ngxdocs-core";
import type { OgImageOptions } from "ngxdocs-core";

interface OgFrontmatter extends Record<string, unknown> {
  title?: string;
  description?: string;
  ogImage?: string;
}

export interface OgPage extends OgImageOptions {
  readonly found: boolean;
}

const CONTENT_ROOT = findContentRoot();

export function resolveOgPage(routeParam: string | undefined): OgPage {
  const route = decodeURIComponent(routeParam ?? "")
    .replace(/\.(?:png|webp)$/i, "")
    .replaceAll(/^\/+|\/+$/g, "");

  if (route === "home") {
    return {
      description:
        "A complete Angular-native documentation framework powered by Analog.",
      found: true,
      path: "ngxdocs.dev",
      siteName: "Ngxdocs",
      title: "Documentation that feels at home in Angular",
    };
  }

  const segments = route.split("/").filter(Boolean);
  const docsIndex = segments.indexOf("docs");
  if (docsIndex === -1) {
    return missingPage(route);
  }

  const prefix = segments.slice(0, docsIndex);
  const slug = segments.slice(docsIndex + 1).join("/") || "quick-start";
  const localizedSlug = [...prefix, slug].filter(Boolean).join("/");
  const candidates = [
    resolve(CONTENT_ROOT, `${localizedSlug}.md`),
    resolve(CONTENT_ROOT, localizedSlug, "index.md"),
  ];
  const filename = candidates.find(isContentFile);
  if (!filename) {
    return missingPage(route);
  }

  const parsed = frontmatter<OgFrontmatter>(readFileSync(filename, "utf8"));
  const title =
    parsed.attributes.title ??
    /^#\s+(.+)$/m.exec(parsed.body)?.[1].trim() ??
    slug.split("/").at(-1) ??
    "Documentation";
  const path = `${prefix.length ? `${prefix.join("/")}/` : ""}docs${
    slug === "quick-start" ? "" : `/${slug}`
  }`;

  return {
    description: parsed.attributes.description,
    found: true,
    path: `ngxdocs.dev/${path}`,
    siteName: "Ngxdocs",
    title,
  };
}

function findContentRoot(): string {
  const roots = [
    resolve(process.cwd(), "apps/docs/src/content"),
    resolve(process.cwd(), "src/content"),
  ];
  return roots.find((root) => existsSync(root)) ?? roots[0];
}

function isContentFile(filename: string): boolean {
  return filename.startsWith(`${CONTENT_ROOT}${sep}`) && existsSync(filename);
}

function missingPage(route: string): OgPage {
  return {
    description: "The requested documentation page could not be found.",
    found: false,
    path: route ? `ngxdocs.dev/${route}` : "ngxdocs.dev/docs",
    siteName: "Ngxdocs",
    title: "Documentation page not found",
  };
}
