import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  createDocSchema,
  createMetaSchema,
  resolvePlugin,
  resolvePlugins,
  transformMDX,
} from "../configuration/src/index";
import {
  adaptContentCollection,
  createContentCollectionSource,
  createMDXSource,
  defineNgxdocsCollection,
} from "./index";

const documents = [
  {
    _meta: { filePath: "guides/install.md" },
    content: "Install the package.",
    frontmatter: { order: 1, section: "Guides", title: "Install" },
  },
  {
    body: "Configure it.",
    description: "Configuration reference",
    slug: "guides/configure",
    title: "Configure",
  },
];

describe("Content Collections adapter", () => {
  it("normalizes generated documents into content files", () => {
    expect(adaptContentCollection(documents)).toEqual([
      {
        attributes: { order: 1, section: "Guides", title: "Install" },
        content: "Install the package.",
        filename: "guides/install.md",
      },
      {
        attributes: {
          description: "Configuration reference",
          title: "Configure",
        },
        content: "Configure it.",
        filename: "guides/configure.md",
        slug: "guides/configure",
      },
    ]);
  });

  it("creates a complete Ngxdocs source", () => {
    const source = createContentCollectionSource(documents);
    expect(source.pages.map((page) => page.slug)).toEqual([
      "guides/install",
      "guides/configure",
    ]);
    expect(source.getPage("guides/install")?.title).toBe("Install");
  });

  it("exposes reusable collection configuration", () => {
    const config = defineNgxdocsCollection("docs", { basePath: "/reference" });
    expect(config.name).toBe("docs");
    expect(config.transform(documents)).toHaveLength(2);
  });

  it("requires an authoritative path", () => {
    expect(() => adaptContentCollection([{ content: "missing path" }])).toThrow(
      "needs a slug"
    );
  });

  it("creates the same page/meta virtual source shape as Fumadocs", () => {
    const doc = { _meta: { filePath: "guide.mdx" }, title: "Guide" };
    const meta = { _meta: { filePath: "meta.json" }, pages: ["guide"] };
    expect(createMDXSource([doc], [meta])).toEqual({
      files: [
        { data: doc, path: "guide.mdx", type: "page" },
        { data: meta, path: "meta.json", type: "meta" },
      ],
    });
  });

  it("compiles and caches serializable Angular MDX data", async () => {
    const calls: unknown[] = [];
    const result = await transformMDX(
      {
        _meta: { filePath: "guide.mdx" },
        content: "# Guide\n\nIntro.\n\n## Install\n\nRun the command.",
      },
      {
        cache: async (key, factory) => {
          calls.push(key);
          return factory(key);
        },
      }
    );

    expect(result.body).toContain('<h2 id="install">Install</h2>');
    expect(result.toc).toEqual([
      { depth: 1, title: "Guide", url: "#guide" },
      { depth: 2, title: "Install", url: "#install" },
    ]);
    expect(result.structuredData).toEqual({
      contents: [
        { content: "Intro.", heading: "guide" },
        { content: "Run the command.", heading: "install" },
      ],
      headings: [
        { content: "Guide", id: "guide" },
        { content: "Install", id: "install" },
      ],
    });
    expect(calls).toHaveLength(1);
  });

  it("resolves plugin options and reusable Zod schema fields", () => {
    const plugin = () => {};
    expect(resolvePlugin(plugin, false)).toBe(false);
    expect(resolvePlugin(plugin, true, { enabled: true })).toEqual([
      plugin,
      { enabled: true },
    ]);
    expect(
      resolvePlugins(
        (items) => [plugin, ...items],
        (items) => [...items, "last"]
      )
    ).toEqual([plugin, "last"]);
    expect(z.object(createDocSchema(z)).parse({ title: "Guide" })).toEqual({
      title: "Guide",
    });
    expect(z.object(createMetaSchema(z)).parse({ pages: ["guide"] })).toEqual({
      pages: ["guide"],
    });
  });
});
