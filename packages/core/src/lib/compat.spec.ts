import { describe, expect, it, vi } from "vitest";

import { frontmatter, getTableOfContents, renderMarkdown } from "./content";
import { updateHref } from "./framework";
import { defineI18n, isMarkdownPreferred } from "./i18n";
import { remarkHeading } from "./mdx-plugins";
import {
  createContentHighlighter,
  createEndpoint,
  createFlexSearchServer,
} from "./search";
import { loader, slugsPlugin, sourceToLLMText } from "./source-compat";

describe("Fumadocs-compatible core capabilities", () => {
  it("parses frontmatter and renders anchored Markdown", () => {
    const parsed = frontmatter(
      "---\ntitle: Core\ndraft: false\norder: 2\n---\n# Hello **world**"
    );
    expect(parsed.attributes).toEqual({
      draft: false,
      order: 2,
      title: "Core",
    });
    expect(renderMarkdown(parsed.body)).toContain('<h1 id="hello-world">');
  });

  it("extracts a normalized table of contents", () => {
    expect(getTableOfContents("# Intro\n## API surface")).toEqual([
      { depth: 1, id: "intro", level: 1, text: "Intro", title: "Intro" },
      {
        depth: 2,
        id: "api-surface",
        level: 2,
        text: "API surface",
        title: "API surface",
      },
    ]);
  });

  it("provides route and locale adapters for Angular/Analog", () => {
    expect(
      updateHref("/docs/[locale]/[...slug]", {
        locale: "en",
        slug: ["core", "source"],
      })
    ).toBe("/docs/en/core/source");
    const i18n = defineI18n({
      defaultLanguage: "en",
      hideLocale: "default-locale",
      languages: ["en", "fr"],
    });
    expect(i18n.parse("/fr/docs/start")).toEqual({
      language: "fr",
      pathname: "/docs/start",
    });
    expect(
      isMarkdownPreferred(
        new Request("https://docs.test", {
          headers: { accept: "text/markdown" },
        })
      )
    ).toBe(true);
  });

  it("runs Markdown transforms with exported metadata", () => {
    const context = { data: {} as Record<string, unknown> };
    remarkHeading().transform("# One\n## Two", context);
    expect(context.data["headings"]).toEqual([
      { depth: 1, title: "One" },
      { depth: 2, title: "Two" },
    ]);
  });

  it("loads pages through plugins and emits LLM-friendly text", () => {
    const source = loader(
      [
        {
          attributes: { description: "Begin", title: "Start" },
          content: "Welcome",
          filename: "guides/start.md",
        },
      ],
      { plugins: [slugsPlugin()] }
    );
    expect(source.getPage("guides/start")?.title).toBe("Start");
    expect(sourceToLLMText(source)).toContain("# Start\n\nBegin\n\nWelcome");
  });

  it("serves ranked local search through a Fetch-compatible endpoint", async () => {
    const server = createFlexSearchServer([
      {
        content: "source loaders",
        id: "core",
        title: "Core API",
        url: "/docs/core",
      },
    ]);
    const response = await createEndpoint(server)(
      new Request("https://docs.test/api/search?query=source")
    );
    expect(await response.json()).toEqual([
      expect.objectContaining({ id: "core", url: "/docs/core" }),
    ]);
    const highlighted = createContentHighlighter("core")("Angular core docs");
    expect(highlighted.some((part) => part.type === "mark")).toBe(true);
    vi.restoreAllMocks();
  });
});
