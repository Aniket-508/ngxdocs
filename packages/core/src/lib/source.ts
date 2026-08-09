import type { EnvironmentProviders, Provider } from "@angular/core";
import {
  InjectionToken,
  inject,
  makeEnvironmentProviders,
} from "@angular/core";

import type { SidebarNode } from "./page-tree";

export interface DocsFrontmatter extends Record<string, unknown> {
  title?: string;
  description?: string;
  section?: string;
  sectionOrder?: number;
  order?: number;
  icon?: string;
  badge?: string;
  hidden?: boolean;
  draft?: boolean;
  full?: boolean;
  toc?: boolean;
}

export interface DocsContentFile<
  TAttributes extends DocsFrontmatter = DocsFrontmatter,
> {
  filename: string;
  slug?: string;
  content?: unknown;
  attributes: TAttributes;
  toc?: readonly DocsTocItem[];
}

export interface DocsTocItem {
  id: string;
  level: number;
  text: string;
}

export interface DocsPage<TSource = DocsContentFile> {
  title: string;
  description: string;
  slug: string;
  href: string;
  section: string;
  sectionOrder: number;
  order: number;
  body: string;
  toc: readonly DocsTocItem[];
  source: TSource;
  data: DocsFrontmatter;
}

export interface DocsSearchResult {
  page: DocsPage;
  score: number;
  excerpt: string;
}

export interface DocsSource {
  readonly pages: readonly DocsPage[];
  getPage(slug: string | readonly string[]): DocsPage | undefined;
  getPageTree(): readonly SidebarNode[];
  generateParams(): readonly { slug: string[] }[];
  search?(query: string, limit?: number): readonly DocsSearchResult[];
}

export interface CreateDocsSourceOptions {
  basePath?: string;
  localeCodes?: readonly string[];
}

export function createDocsSource(
  files: readonly DocsContentFile<DocsFrontmatter>[],
  options: CreateDocsSourceOptions = {}
): DocsPage[] {
  const basePath = (options.basePath ?? "/docs").replace(/\/$/, "");
  const localeCodes = new Set(options.localeCodes ?? []);

  return files
    .filter((file) => !file.attributes.hidden && !file.attributes.draft)
    .map((file) => {
      const slug = normalizeSlug(file.slug || file.filename, localeCodes);
      return {
        body: typeof file.content === "string" ? file.content : "",
        data: file.attributes,
        description: file.attributes.description || "",
        href: `${basePath}/${slug}`,
        order: file.attributes.order ?? 100,
        section: file.attributes.section || "Documentation",
        sectionOrder: file.attributes.sectionOrder ?? 100,
        slug,
        source: file,
        title: file.attributes.title || humanize(slug),
        toc: file.toc ?? [],
      } satisfies DocsPage;
    })
    .filter(
      (page, index, pages) =>
        pages.findIndex((candidate) => candidate.slug === page.slug) === index
    )
    .sort(
      (a, b) =>
        a.sectionOrder - b.sectionOrder ||
        a.order - b.order ||
        a.title.localeCompare(b.title)
    );
}

export function createSource(
  files: readonly DocsContentFile<DocsFrontmatter>[],
  options: CreateDocsSourceOptions = {}
): DocsSource {
  const pages = createDocsSource(files, options);
  const tree = createPageTree(pages);
  return {
    generateParams: () =>
      pages.map((page) => ({ slug: page.slug.split("/").filter(Boolean) })),
    getPage(slug) {
      const value = Array.isArray(slug) ? slug.join("/") : slug;
      return pages.find((page) => page.slug === value);
    },
    getPageTree: () => tree,
    pages,
  };
}

export function createPageTree(pages: readonly DocsPage[]): SidebarNode[] {
  const sections = new Map<string, { order: number; items: SidebarNode[] }>();
  for (const page of pages) {
    const entry = sections.get(page.section) ?? {
      items: [],
      order: page.sectionOrder,
    };
    entry.order = Math.min(entry.order, page.sectionOrder);
    entry.items.push({
      badge: typeof page.data.badge === "string" ? page.data.badge : undefined,
      description: page.description,
      icon: typeof page.data.icon === "string" ? page.data.icon : undefined,
      id: page.slug,
      kind: "doc",
      label: page.title,
    });
    sections.set(page.section, entry);
  }

  return [...sections.entries()]
    .sort((a, b) => a[1].order - b[1].order || a[0].localeCompare(b[0]))
    .flatMap(([label, value], index) => {
      if (label === "Documentation" || label === "Overview") {
        return value.items;
      }
      const category: SidebarNode = {
        collapsible: true,
        defaultOpen: index === 0,
        items: value.items,
        kind: "category",
        label,
      };
      return [category];
    });
}

export const NGX_DOCS_SOURCE = new InjectionToken<DocsSource>(
  "NGX_DOCS_SOURCE"
);

export function provideDocsSource(
  sourceOrFactory: DocsSource | (() => DocsSource)
): EnvironmentProviders | Provider {
  return makeEnvironmentProviders([
    typeof sourceOrFactory === "function"
      ? { provide: NGX_DOCS_SOURCE, useFactory: sourceOrFactory }
      : { provide: NGX_DOCS_SOURCE, useValue: sourceOrFactory },
  ]);
}

export function injectDocsSource(): DocsSource {
  return inject(NGX_DOCS_SOURCE);
}

function normalizeSlug(
  value: string,
  localeCodes: ReadonlySet<string>
): string {
  const parts = value
    .replaceAll("\\", "/")
    .replace(/^\/?(?:src\/)?content\//, "")
    .replace(/\.(?:md|mdx)$/, "")
    .replaceAll(/^\/+|\/+$/g, "")
    .split("/")
    .filter(Boolean);
  if (parts[0] && localeCodes.has(parts[0])) {
    parts.shift();
  }
  if (parts.at(-1) === "index") {
    parts.pop();
  }
  return parts.join("/");
}

function humanize(slug: string): string {
  const parts = slug.split("/");
  return (parts.at(-1) || slug)
    .replaceAll(/[-_]/g, " ")
    .replaceAll(/\b\w/g, (letter: string) => letter.toUpperCase());
}
