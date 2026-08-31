import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { createSource } from "ngxdocs-core";
import type { DocsSource } from "ngxdocs-core";
import { describe, expect, it } from "vitest";

import { resolveImageSrc } from "./image-resolver";
import { exportEpub } from "./index";
import { markdownToHtml } from "./markdown-to-html";

describe("EPUB export", () => {
  it("creates an EPUB 3 archive and optionally writes it to disk", async () => {
    const directory = await mkdtemp(path.join(tmpdir(), "ngxdocs-epub-"));
    const outputPath = path.join(directory, "nested", "handbook.epub");
    try {
      const source = createSource([
        {
          attributes: { order: 1, title: "Introduction" },
          content: "## Angular native\n\nHello EPUB.",
          filename: "intro.md",
        },
      ]);
      const archive = await exportEpub({
        author: "Tarkaworks",
        outputPath,
        source,
        title: "Ngxdocs",
      });

      expect(archive.subarray(0, 2).toString()).toBe("PK");
      expect(archive.toString()).toContain("application/epub+zip");
      expect(archive.toString()).toContain("OEBPS/content.opf");
      expect(await readFile(outputPath)).toEqual(archive);
    } finally {
      await rm(directory, { force: true, recursive: true });
    }
  });

  it("uses sidebar order before source order and applies include then exclude filters", async () => {
    const base = createSource([
      {
        attributes: { title: "First" },
        content: "First",
        filename: "first.md",
      },
      {
        attributes: { title: "Second" },
        content: "Second",
        filename: "second.md",
      },
      {
        attributes: { title: "Third" },
        content: "Third",
        filename: "third.md",
      },
    ]);
    const source: DocsSource = {
      ...base,
      getPageTree: () => [
        {
          items: [
            { id: "second", kind: "doc", label: "Second" },
            { id: "first", kind: "doc", label: "First" },
            { id: "third", kind: "doc", label: "Third" },
          ],
          kind: "category",
          label: "Guide",
        },
      ],
      pages: [...base.pages].reverse(),
    };
    const visited: string[] = [];

    await exportEpub({
      excludePages: (page) => page.slug === "first",
      getMarkdown(page) {
        visited.push(page.slug);
        return page.body;
      },
      includePages: (page) => page.slug !== "third",
      source,
      title: "Ordered docs",
    });

    expect(visited).toEqual(["second"]);
  });
});

describe("EPUB Markdown images", () => {
  it("resolves public, relative, remote, data, and protocol-relative image sources", async () => {
    const directory = await mkdtemp(
      path.join(tmpdir(), "ngxdocs-epub-images-")
    );
    const pageDir = path.join(directory, "guide");
    const publicDir = path.join(directory, "public");
    try {
      await writeFile(path.join(directory, "relative.png"), "image");
      await writeFile(path.join(directory, "public.png"), "image");

      expect(resolveImageSrc("../relative.png", pageDir, publicDir)).toMatch(
        /^file:\/\//
      );
      expect(resolveImageSrc("/public.png", pageDir, directory)).toMatch(
        /^file:\/\//
      );
      expect(
        resolveImageSrc("https://example.com/image.png", pageDir, publicDir)
      ).toBe("https://example.com/image.png");
      expect(
        resolveImageSrc("//cdn.example.com/image.png", pageDir, publicDir)
      ).toBe("https://cdn.example.com/image.png");
      expect(
        resolveImageSrc("data:image/png;base64,AA==", pageDir, publicDir)
      ).toBe("data:image/png;base64,AA==");
      expect(
        resolveImageSrc("missing.png", pageDir, publicDir)
      ).toBeUndefined();
    } finally {
      await rm(directory, { force: true, recursive: true });
    }
  });

  it("supports GFM and removes images that cannot be resolved", async () => {
    const html = await markdownToHtml(
      "| Framework | Runtime |\n| --- | --- |\n| Angular | Analog |\n\n![missing](missing.png)",
      process.cwd(),
      path.join(process.cwd(), "public")
    );

    expect(html).toContain("<table>");
    expect(html).toContain("Angular");
    expect(html).not.toContain("missing.png");
    expect(html).not.toContain("<img");
  });
});
