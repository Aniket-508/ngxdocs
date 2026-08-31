import { readFile, stat } from "node:fs/promises";
import { basename, dirname, relative, resolve } from "node:path";

import frontMatter from "front-matter";
import { Marked } from "marked";
import { createSource } from "ngxdocs-core";
import type {
  DocsContentFile,
  DocsFrontmatter,
  DocsSource,
} from "ngxdocs-core";
import { glob } from "tinyglobby";

import { transformObsidianMarkdown } from "./transform";
import type { ObsidianLinkTarget } from "./transform";

export {
  transformObsidianMarkdown,
  type ObsidianLinkTarget,
  type ObsidianTransformOptions,
  type ObsidianTransformResult,
} from "./transform";

export interface ObsidianFrontmatter extends DocsFrontmatter {
  aliases?: string | readonly string[];
  permalink?: string;
}

export interface ObsidianOptions {
  vault?: string;
  dir?: string;
  include?: readonly string[];
  ignore?: readonly string[];
  basePath?: string;
  assetBasePath?: string;
}

export interface ObsidianSource {
  readonly dir: string;
  readonly include: readonly string[];
  load(): Promise<DocsSource>;
  invalidate(file?: string): void;
  invalidateFile(file: string): void;
  invalidateAll(): void;
  devServer(url?: string): Promise<void>;
  resolve(target: string): ObsidianLinkTarget | undefined;
}

export type ObsidianConfig = ObsidianOptions;
export interface ObsidianCompilerOptions {
  transform?: (markdown: string, file: string) => string | Promise<string>;
}
export interface ObsidianPage extends ObsidianFrontmatter {
  content: string;
  frontmatter: ObsidianFrontmatter;
  load(): Promise<ObsidianRenderer>;
}
export const defaultInclude = ["**/*.md"] as const;

export interface ParsedMediaFile {
  path: string;
  absolutePath: string;
  url: string;
}

export interface VaultStorageOptions {
  url?: (file: ParsedMediaFile) => string | Promise<string>;
}

export interface ObsidianRendererOptions {
  markdown: string;
  filePath?: string;
  toc?: DocsTocEntry[];
  structuredData?: ObsidianStructuredData;
}

export interface DocsTocEntry {
  id: string;
  level: number;
  title: string;
}

export interface ObsidianStructuredData {
  headings: { id: string; level: number; content: string }[];
  contents: { heading?: string; content: string }[];
}

export interface ObsidianRendererResult {
  toc: DocsTocEntry[];
  body: string;
}

export interface ObsidianRenderer {
  structuredData: ObsidianStructuredData;
  render(components?: Record<string, unknown>): Promise<ObsidianRendererResult>;
  renderSync(components?: Record<string, unknown>): ObsidianRendererResult;
  serialize(): ObsidianRendererOptions;
}

export const frontmatterSchema = {
  parse(value: unknown): ObsidianFrontmatter {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new TypeError("Obsidian frontmatter must be an object");
    }
    const result = value as ObsidianFrontmatter;
    if (result.title !== undefined && typeof result.title !== "string") {
      throw new TypeError("Obsidian frontmatter title must be a string");
    }
    return result;
  },
};

export function rendererFromSerialized(
  options: ObsidianRendererOptions
): ObsidianRenderer {
  const structuredData =
    options.structuredData ?? createObsidianStructuredData(options.markdown);
  const toc =
    options.toc ??
    structuredData.headings.map((heading) => ({
      id: heading.id,
      level: heading.level,
      title: heading.content,
    }));
  const parser = new Marked();
  const renderSync = (): ObsidianRendererResult => ({
    body: parser.parse(options.markdown, { async: false }) as string,
    toc,
  });
  return {
    async render() {
      return renderSync();
    },
    renderSync,
    serialize() {
      return { ...options, structuredData, toc };
    },
    structuredData,
  };
}

function createObsidianStructuredData(
  markdown: string
): ObsidianStructuredData {
  const headings: ObsidianStructuredData["headings"] = [];
  const contents: ObsidianStructuredData["contents"] = [];
  let heading: string | undefined;
  for (const line of markdown.split("\n")) {
    const match = /^(#{1,6})\s+(.+)$/.exec(line);
    if (match) {
      heading = slug(match[2]);
      headings.push({ content: match[2], id: heading, level: match[1].length });
    } else if (line.trim()) {
      contents.push({ content: line.trim(), heading });
    }
  }
  return { contents, headings };
}

interface VaultPage {
  path: string;
  slug: string;
  title: string;
  attributes: ObsidianFrontmatter;
  body: string;
}

export function obsidian(options: ObsidianOptions): ObsidianSource {
  const root = options.vault ?? options.dir;
  if (!root) {
    throw new TypeError("[@ngxdocs/obsidian] `dir` or `vault` is required");
  }
  const vault = resolve(root);
  const include = options.include ?? defaultInclude;
  const fileCache = new Map<string, { fingerprint: string; page: VaultPage }>();
  let sourceCache: Promise<DocsSource> | undefined;
  let targets = new Map<string, ObsidianLinkTarget>();

  const scan = async (): Promise<VaultPage[]> => {
    const files = await glob(include, {
      absolute: true,
      cwd: vault,
      ignore: [".obsidian/**", ...(options.ignore ?? [])],
    });
    const pages = await Promise.all(
      files.sort().map(async (path) => {
        const info = await stat(path);
        const fingerprint = `${info.mtimeMs}:${info.size}`;
        const cached = fileCache.get(path);
        if (cached?.fingerprint === fingerprint) {
          return cached.page;
        }
        const parsed = frontMatter<ObsidianFrontmatter>(
          await readFile(path, "utf8")
        );
        const relativePath = relative(vault, path).replaceAll("\\", "/");
        const slug =
          parsed.attributes.permalink?.replaceAll(/^\/+|\/+$/g, "") ||
          relativePath
            .replace(/\.md$/i, "")
            .replace(/(^|\/)index$/i, "$1")
            .replace(/\/$/, "")
            .toLowerCase();
        const title = parsed.attributes.title ?? basename(path, ".md");
        const page = {
          attributes: parsed.attributes,
          body: parsed.body,
          path,
          slug,
          title,
        };
        fileCache.set(path, { fingerprint, page });
        return page;
      })
    );
    const current = new Set(files);
    for (const path of fileCache.keys()) {
      if (!current.has(path)) {
        fileCache.delete(path);
      }
    }
    targets = createTargetIndex(pages);
    return pages;
  };

  return {
    async devServer(url) {
      const moduleName = "@ngxdocs/local-content/dev/ws";
      const dev = (await import(moduleName)) as {
        watchWithDevServer(
          source: ObsidianSource,
          options?: { url?: string }
        ): Promise<() => void>;
      };
      await dev.watchWithDevServer(this, { url });
    },
    dir: vault,
    include,
    invalidate(file) {
      sourceCache = undefined;
      if (file) {
        fileCache.delete(resolve(vault, file));
      } else {
        fileCache.clear();
      }
    },
    invalidateAll() {
      sourceCache = undefined;
      fileCache.clear();
    },
    invalidateFile(file) {
      sourceCache = undefined;
      fileCache.delete(resolve(file));
    },
    load() {
      sourceCache ??= scan().then((pages) => {
        const files: DocsContentFile[] = pages.map((page, order) => {
          const transformed = transformObsidianMarkdown(page.body, {
            resolveAsset: (target) => {
              const from = dirname(relative(vault, page.path)).replaceAll(
                "\\",
                "/"
              );
              const asset = [
                options.assetBasePath ?? "/assets/obsidian",
                from,
                target,
              ]
                .filter(Boolean)
                .join("/")
                .replace(/\/{2,}/g, "/");
              return encodeURI(asset);
            },
            resolveLink: (target) => targets.get(normalizeTarget(target)),
          });
          return {
            attributes: {
              ...page.attributes,
              order,
              sourcePath: relative(vault, page.path),
              title: page.title,
            },
            content: transformed.markdown,
            filename: `${page.slug}.md`,
            slug: page.slug,
          };
        });
        return createSource(files, { basePath: options.basePath });
      });
      return sourceCache;
    },
    resolve(target) {
      return targets.get(normalizeTarget(target));
    },
  };
}

function createTargetIndex(
  pages: readonly VaultPage[]
): Map<string, ObsidianLinkTarget> {
  const index = new Map<string, ObsidianLinkTarget>();
  for (const page of pages) {
    const target = { slug: page.slug, title: page.title };
    const aliases =
      typeof page.attributes.aliases === "string"
        ? [page.attributes.aliases]
        : (page.attributes.aliases ?? []);
    for (const key of [
      page.slug,
      page.title,
      basename(page.path, ".md"),
      ...aliases,
    ]) {
      index.set(normalizeTarget(key), target);
    }
  }
  return index;
}

function normalizeTarget(value: string): string {
  return value.replace(/\.md$/i, "").replaceAll("\\", "/").toLowerCase().trim();
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replaceAll(/[^\p{L}\p{N}]+/gu, "-")
    .replaceAll(/^-|-$/g, "");
}
