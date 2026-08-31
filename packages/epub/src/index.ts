import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

import epubModule from "epub-gen-memory";
import type { Options } from "epub-gen-memory";
import type { DocsContentFile, DocsPage } from "ngxdocs-core";

import { defaultEpubStyles } from "./default-styles.js";
import { markdownToHtml } from "./markdown-to-html.js";
import { getPagesInTreeOrder } from "./toc-builder.js";
import type { EpubExportOptions } from "./types.js";

type EpubGenerator = (
  options: Options,
  content: { title: string; content: string }[]
) => Promise<Buffer>;

// `epub-gen-memory` publishes CommonJS with a transpiled `default` export.
// Node's native ESM interop therefore exposes one more `default` layer than
// Vite/Vitest's optimized module loader.
const generateEpub: EpubGenerator =
  typeof epubModule === "function"
    ? (epubModule as EpubGenerator)
    : (epubModule as unknown as { default: EpubGenerator }).default;

export { defaultEpubStyles } from "./default-styles.js";
export type { EpubConfig, EpubExportOptions } from "./types.js";

function getPageDir(page: DocsPage, cwd: string): string {
  const filename = (page.source as DocsContentFile | undefined)?.filename;
  if (!filename) {
    return cwd;
  }
  if (path.isAbsolute(filename)) {
    return path.dirname(filename);
  }
  return path.resolve(cwd, path.dirname(filename));
}

function resolveCoverPath(
  cover: string | undefined,
  cwd: string,
  publicDir?: string
): string | undefined {
  if (!cover) {
    return undefined;
  }
  if (
    cover.startsWith("file://") ||
    cover.startsWith("http://") ||
    cover.startsWith("https://")
  ) {
    return cover;
  }
  if (cover.startsWith("/")) {
    const base = publicDir ?? path.join(cwd, "public");
    return pathToFileURL(path.join(base, cover.slice(1))).href;
  }
  return pathToFileURL(path.resolve(cwd, cover)).href;
}

/**
 * Export an Ngxdocs source to an EPUB 3 buffer.
 *
 * Pages follow their sidebar navigation order, with `source.pages` used as a
 * fallback for custom sources whose tree does not resolve to pages.
 */
export async function exportEpub(options: EpubExportOptions): Promise<Buffer> {
  const cwd = process.cwd();
  const {
    source,
    getMarkdown = (page) => page.body,
    title,
    author = "anonymous",
    description,
    language = "en",
    publisher = "anonymous",
    cover,
    outputPath,
    includePages,
    excludePages,
    css,
    publicDir = path.resolve("public"),
  } = options;

  const orderedPages = getPagesInTreeOrder(source.getPageTree(), (id) =>
    source.getPage(id)
  );
  const pages = orderedPages.length > 0 ? orderedPages : source.pages;
  const filteredPages = pages.filter((page) => {
    if (includePages && !includePages(page)) {
      return false;
    }
    if (excludePages && excludePages(page)) {
      return false;
    }
    return true;
  });

  const chapters: { title: string; content: string }[] = [];
  for (const page of filteredPages) {
    const markdown = await getMarkdown(page);
    if (!markdown) {
      continue;
    }

    const slugParts = page.slug.split("/");
    chapters.push({
      content: await markdownToHtml(markdown, getPageDir(page, cwd), publicDir),
      title: page.title || slugParts[slugParts.length - 1] || "Untitled",
    });
  }

  const epubOptions: Options = {
    author: Array.isArray(author) ? author : [author],
    cover: resolveCoverPath(cover, cwd, publicDir) ?? cover,
    css: css ?? defaultEpubStyles,
    description,
    lang: language,
    numberChaptersInTOC: true,
    prependChapterTitles: true,
    publisher,
    title,
    tocTitle: "Table of Contents",
  };
  const buffer = await generateEpub(epubOptions, chapters);

  if (outputPath) {
    await mkdir(path.dirname(outputPath), { recursive: true });
    await writeFile(outputPath, buffer);
  }
  return buffer;
}
