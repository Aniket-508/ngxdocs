import { describe, expect, it, vi } from "vitest";
import { renderToc } from "../client/src/index";
import { createSanitySource, portableTextToToc, renderPortableTextToHtml } from "./index";

const body = [
  { _type: "block", style: "h2", children: [{ _type: "span" as const, text: "Angular setup" }] },
  { _type: "block", style: "normal", children: [{ _type: "span" as const, text: "Install it." }] },
];

describe("Sanity adapter", () => {
  it("loads GROQ documents and emits ngxdocs pages", async () => {
    const fetch = vi.fn(async () => [
      { _id: "doc", title: "Guide", slug: { current: "guide" }, body },
    ]);
    const source = createSanitySource({ docType: "documentation", client: { fetch } });
    expect((await source.toDocsSource()).getPage("guide")?.toc[0].text).toBe("Angular setup");
    await source.load();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][1]).toEqual({ docType: "documentation" });
  });

  it("renders portable text and extracts headings", () => {
    expect(portableTextToToc(body)).toEqual([
      { id: "angular-setup", level: 2, text: "Angular setup" },
    ]);
    expect(renderPortableTextToHtml(body)).toContain('<h2 id="angular-setup">Angular setup</h2>');
  });

  it("exposes Fumadocs-equivalent lazy files, loading, structure, and client TOC", async () => {
    const fetch = vi.fn(async (query: string) => {
      if (query.includes("structuredBody")) {
        return {
          structuredBody: [
            { _key: "setup", heading: "h2", content: " Setup " },
            { content: "Install it." },
          ],
        };
      }
      if (query.includes("&& _id")) {
        return {
          _id: "doc",
          _type: "documentation",
          title: "Guide",
          _toc: [{ _key: "setup", _type: "block", style: "h2", level: 2 }],
        };
      }
      return [
        {
          _id: "doc",
          _type: "documentation",
          title: "Guide",
          slug: { current: "guides/start" },
        },
      ];
    });
    const source = createSanitySource({
      docType: "documentation",
      baseDir: "content",
      sanityFetch: async ({ query, params }) => ({ data: await fetch(query, params) }),
    });
    const [file] = await source.files();

    expect(file.path).toBe("content/guides/start.mdx");
    expect(file.slugs).toEqual(["guides", "start"]);
    const loaded = await file.data.load();
    expect(loaded.renderToc({ render: (item) => item._key })).toEqual([
      { depth: 2, title: "setup", url: "#setup" },
    ]);
    expect(await file.data.structuredData()).toEqual({
      headings: [{ id: "setup", content: "Setup" }],
      contents: [{ heading: "setup", content: "Install it." }],
    });
    expect(
      renderToc({ toc: loaded._toc, render: (item) => `${String(item.style)}:${item._key}` }),
    ).toEqual([{ depth: 2, title: "undefined:setup", url: "#setup" }]);
  });
});
