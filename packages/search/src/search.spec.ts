import { describe, expect, it } from "vitest";
import type { DocsPage } from "ngxdocs-core";
import {
  createAlgoliaSearchClient,
  createFlexSearchServer,
  createMixedbreadSearchClient,
  createOramaCloudSearchClient,
  createSearchRequestHandler,
  createSearchIndex,
  currentLocaleFromPath,
  localizeHitUrl,
  sharesWordPrefix,
} from "./index";

describe("localized search URLs", () => {
  const indexed = new Set(["de", "es"]);

  it("reads a supported locale prefix and falls back to the default", () => {
    expect(currentLocaleFromPath("/de/docs/start", indexed, "en")).toBe("de");
    expect(currentLocaleFromPath("/docs/start", indexed, "en")).toBe("en");
  });

  it("rewrites an indexed result into the active locale", () => {
    expect(localizeHitUrl("https://example.com/es/docs/start?q=1#intro", "de", indexed, "en")).toBe(
      "/de/docs/start?q=1#intro",
    );
  });

  it("strips locale prefixes for the default locale", () => {
    expect(localizeHitUrl("/es/docs/start", "en", indexed, "en")).toBe("/docs/start");
  });

  it("matches closely related title forms without broad short-prefix matches", () => {
    expect(sharesWordPrefix("Theming", "theme")).toBe(true);
    expect(sharesWordPrefix("Themes", "theming")).toBe(true);
    expect(sharesWordPrefix("Theming", "the")).toBe(false);
  });
});

describe("static search index", () => {
  const page = {
    title: "Theming",
    description: "Customize color tokens.",
    slug: "guides/theming",
    href: "/docs/guides/theming",
    section: "Guides",
    sectionOrder: 1,
    order: 1,
    body: "Persistent dark mode and semantic CSS variables.",
    toc: [],
    data: {},
    source: { filename: "theming.md", attributes: {} },
  } satisfies DocsPage;

  it("ranks title variants and body matches", () => {
    const index = createSearchIndex([page]);
    expect(index.search("theme")[0].page.slug).toBe("guides/theming");
    expect(index.search("dark")[0].excerpt).toContain("dark mode");
  });

  it("partitions local indexes by locale", () => {
    const server = createFlexSearchServer(
      [page, { ...page, slug: "de/theming", href: "/de/docs/theming", data: { locale: "de" } }],
      { localeOf: (entry) => String(entry.data.locale ?? "en") },
    );
    expect(server.locales).toEqual(["de", "en"]);
    expect(server.search("theme", { locale: "de" })[0].page.href).toBe("/de/docs/theming");
  });
});

describe("hosted search adapters", () => {
  const hit = {
    objectID: "intro",
    url: "/docs/introduction",
    title: "Introduction",
    description: "Start here",
    content: "Build Angular documentation.",
    locale: "en",
    score: 0.9,
  };

  it("maps Algolia hits and forwards filters", async () => {
    const searchSingleIndex = vi.fn(async () => ({ hits: [hit] }));
    const client = createAlgoliaSearchClient({ indexName: "docs", client: { searchSingleIndex } });
    expect((await client.search("angular", { locale: "en" }))[0].page.title).toBe("Introduction");
    expect(searchSingleIndex).toHaveBeenCalledWith(
      expect.objectContaining({ searchParams: expect.objectContaining({ filters: "locale:en" }) }),
    );
  });

  it("maps Orama Cloud wrapped hits", async () => {
    const search = vi.fn(async () => ({ hits: [{ document: hit, score: 0.8 }] }));
    const client = createOramaCloudSearchClient({ client: { search } });
    expect((await client.search("angular"))[0].score).toBe(0.8);
  });

  it("maps Mixedbread semantic results", async () => {
    const search = vi.fn(async () => ({ data: [hit] }));
    const client = createMixedbreadSearchClient({
      storeIdentifier: "docs",
      client: { search },
    });
    expect((await client.search("angular"))[0].page.href).toBe("/docs/introduction");
  });

  it("exposes a Fetch request handler for Analog routes", async () => {
    const handler = createSearchRequestHandler({
      search: async () => [
        {
          page: {
            title: "Introduction",
            description: "",
            slug: "introduction",
            href: "/docs/introduction",
            section: "Docs",
            sectionOrder: 1,
            order: 1,
            body: "",
            toc: [],
            data: {},
            source: { filename: "introduction.md", attributes: {} },
          },
          score: 1,
          excerpt: "",
        },
      ],
    });
    const response = await handler(new Request("https://docs.example.com/api/search?query=intro"));
    expect(response.status).toBe(200);
    expect(await response.json()).toHaveLength(1);
  });
});
