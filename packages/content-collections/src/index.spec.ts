import { describe, expect, it } from "vitest";
import {
  adaptContentCollection,
  createContentCollectionSource,
  createMDXSource,
  defineNgxdocsCollection,
} from "./index";
import {
  createDocSchema,
  createMetaSchema,
  resolvePlugin,
  resolvePlugins,
  transformMDX,
} from "../configuration/src/index";
import { z } from "zod";

const documents = [
  {
    _meta: { filePath: "guides/install.md" },
    content: "Install the package.",
    frontmatter: { title: "Install", section: "Guides", order: 1 },
  },
  {
    slug: "guides/configure",
    body: "Configure it.",
    title: "Configure",
    description: "Configuration reference",
  },
];

describe("Content Collections adapter", () => {
  it("normalizes generated documents into content files", () => {
    expect(adaptContentCollection(documents)).toEqual([
      {
        filename: "guides/install.md",
        content: "Install the package.",
        attributes: { title: "Install", section: "Guides", order: 1 },
      },
      {
        filename: "guides/configure.md",
        slug: "guides/configure",
        content: "Configure it.",
        attributes: { title: "Configure", description: "Configuration reference" },
      },
    ]);
  });

  it("creates a complete ngxdocs source", () => {
    const source = createContentCollectionSource(documents);
    expect(source.pages.map((page) => page.slug)).toEqual(["guides/install", "guides/configure"]);
    expect(source.getPage("guides/install")?.title).toBe("Install");
  });

  it("exposes reusable collection configuration", () => {
    const config = defineNgxdocsCollection("docs", { basePath: "/reference" });
    expect(config.name).toBe("docs");
    expect(config.transform(documents)).toHaveLength(2);
  });

  it("requires an authoritative path", () => {
    expect(() => adaptContentCollection([{ content: "missing path" }])).toThrow("needs a slug");
  });

  it("creates the same page/meta virtual source shape as Fumadocs", () => {
    const doc = { _meta: { filePath: "guide.mdx" }, title: "Guide" };
    const meta = { _meta: { filePath: "meta.json" }, pages: ["guide"] };
    expect(createMDXSource([doc], [meta])).toEqual({
      files: [
        { type: "page", data: doc, path: "guide.mdx" },
        { type: "meta", data: meta, path: "meta.json" },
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
      },
    );

    expect(result.body).toContain('<h2 id="install">Install</h2>');
    expect(result.toc).toEqual([
      { title: "Guide", url: "#guide", depth: 1 },
      { title: "Install", url: "#install", depth: 2 },
    ]);
    expect(result.structuredData).toEqual({
      headings: [
        { id: "guide", content: "Guide" },
        { id: "install", content: "Install" },
      ],
      contents: [
        { heading: "guide", content: "Intro." },
        { heading: "install", content: "Run the command." },
      ],
    });
    expect(calls).toHaveLength(1);
  });

  it("resolves plugin options and reusable Zod schema fields", () => {
    const plugin = () => undefined;
    expect(resolvePlugin(plugin, false)).toBe(false);
    expect(resolvePlugin(plugin, true, { enabled: true })).toEqual([plugin, { enabled: true }]);
    expect(
      resolvePlugins(
        (items) => [plugin, ...items],
        (items) => [...items, "last"],
      ),
    ).toEqual([plugin, "last"]);
    expect(z.object(createDocSchema(z)).parse({ title: "Guide" })).toEqual({ title: "Guide" });
    expect(z.object(createMetaSchema(z)).parse({ pages: ["guide"] })).toEqual({
      pages: ["guide"],
    });
  });
});
