import { describe, expect, it, vi } from "vitest";

import { renderToc } from "../client/src/index";
import {
  createSanitySource,
  portableTextToToc,
  renderPortableTextToHtml,
} from "./index";

const body = [
  {
    _type: "block",
    children: [{ _type: "span" as const, text: "Angular setup" }],
    style: "h2",
  },
  {
    _type: "block",
    children: [{ _type: "span" as const, text: "Install it." }],
    style: "normal",
  },
];

describe("Sanity adapter", () => {
  it("loads GROQ documents and emits ngxdocs pages", async () => {
    const fetch = vi.fn(async () => [
      { _id: "doc", body, slug: { current: "guide" }, title: "Guide" },
    ]);
    const source = createSanitySource({
      client: { fetch },
      docType: "documentation",
    });
    expect((await source.toDocsSource()).getPage("guide")?.toc[0].text).toBe(
      "Angular setup"
    );
    await source.load();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][1]).toEqual({ docType: "documentation" });
  });

  it("renders portable text and extracts headings", () => {
    expect(portableTextToToc(body)).toEqual([
      { id: "angular-setup", level: 2, text: "Angular setup" },
    ]);
    expect(renderPortableTextToHtml(body)).toContain(
      '<h2 id="angular-setup">Angular setup</h2>'
    );
  });

  it("exposes Fumadocs-equivalent lazy files, loading, structure, and client TOC", async () => {
    const fetch = vi.fn(async (query: string) => {
      if (query.includes("structuredBody")) {
        return {
          structuredBody: [
            { _key: "setup", content: " Setup ", heading: "h2" },
            { content: "Install it." },
          ],
        };
      }
      if (query.includes("&& _id")) {
        return {
          _id: "doc",
          _toc: [{ _key: "setup", _type: "block", level: 2, style: "h2" }],
          _type: "documentation",
          title: "Guide",
        };
      }
      return [
        {
          _id: "doc",
          _type: "documentation",
          slug: { current: "guides/start" },
          title: "Guide",
        },
      ];
    });
    const source = createSanitySource({
      baseDir: "content",
      docType: "documentation",
      sanityFetch: async ({ query, params }) => ({
        data: await fetch(query, params),
      }),
    });
    const [file] = await source.files();

    expect(file.path).toBe("content/guides/start.mdx");
    expect(file.slugs).toEqual(["guides", "start"]);
    const loaded = await file.data.load();
    expect(loaded.renderToc({ render: (item) => item._key })).toEqual([
      { depth: 2, title: "setup", url: "#setup" },
    ]);
    expect(await file.data.structuredData()).toEqual({
      contents: [{ content: "Install it.", heading: "setup" }],
      headings: [{ content: "Setup", id: "setup" }],
    });
    expect(
      renderToc({
        render: (item) => `${String(item.style)}:${item._key}`,
        toc: loaded._toc,
      })
    ).toEqual([{ depth: 2, title: "undefined:setup", url: "#setup" }]);
  });
});
