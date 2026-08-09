import type { DocsPage } from "ngxdocs-core";
import { describe, expect, it } from "vitest";

import {
  createAlgoliaSearchClient,
  createFlexSearchServer,
  createMixedbreadSearchClient,
  createOramaCloudSearchClient,
  createSearchIndex,
  createSearchRequestHandler,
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
    expect(
      localizeHitUrl(
        "https://example.com/es/docs/start?q=1#intro",
        "de",
        indexed,
        "en"
      )
    ).toBe("/de/docs/start?q=1#intro");
  });

  it("strips locale prefixes for the default locale", () => {
    expect(localizeHitUrl("/es/docs/start", "en", indexed, "en")).toBe(
      "/docs/start"
    );
  });

  it("matches closely related title forms without broad short-prefix matches", () => {
    expect(sharesWordPrefix("Theming", "theme")).toBe(true);
    expect(sharesWordPrefix("Themes", "theming")).toBe(true);
    expect(sharesWordPrefix("Theming", "the")).toBe(false);
  });
});

describe("static search index", () => {
  const page = {
    body: "Persistent dark mode and semantic CSS variables.",
    data: {},
    description: "Customize color tokens.",
    href: "/docs/guides/theming",
    order: 1,
    section: "Guides",
    sectionOrder: 1,
    slug: "guides/theming",
    source: { attributes: {}, filename: "theming.md" },
    title: "Theming",
    toc: [],
  } satisfies DocsPage;

  it("ranks title variants and body matches", () => {
    const index = createSearchIndex([page]);
    expect(index.search("theme")[0].page.slug).toBe("guides/theming");
    expect(index.search("dark")[0].excerpt).toContain("dark mode");
  });

  it("partitions local indexes by locale", () => {
    const server = createFlexSearchServer(
      [
        page,
        {
          ...page,
          data: { locale: "de" },
          href: "/de/docs/theming",
          slug: "de/theming",
        },
      ],
      { localeOf: (entry) => String(entry.data.locale ?? "en") }
    );
    expect(server.locales).toEqual(["de", "en"]);
    expect(server.search("theme", { locale: "de" })[0].page.href).toBe(
      "/de/docs/theming"
    );
  });
});

describe("hosted search adapters", () => {
  const hit = {
    content: "Build Angular documentation.",
    description: "Start here",
    locale: "en",
    objectID: "intro",
    score: 0.9,
    title: "Introduction",
    url: "/docs/introduction",
  };

  it("maps Algolia hits and forwards filters", async () => {
    const searchSingleIndex = vi.fn(async () => ({ hits: [hit] }));
    const client = createAlgoliaSearchClient({
      client: { searchSingleIndex },
      indexName: "docs",
    });
    expect(
      (await client.search("angular", { locale: "en" }))[0].page.title
    ).toBe("Introduction");
    expect(searchSingleIndex).toHaveBeenCalledWith(
      expect.objectContaining({
        searchParams: expect.objectContaining({ filters: "locale:en" }),
      })
    );
  });

  it("maps Orama Cloud wrapped hits", async () => {
    const search = vi.fn(async () => ({
      hits: [{ document: hit, score: 0.8 }],
    }));
    const client = createOramaCloudSearchClient({ client: { search } });
    expect((await client.search("angular"))[0].score).toBe(0.8);
  });

  it("maps Mixedbread semantic results", async () => {
    const search = vi.fn(async () => ({ data: [hit] }));
    const client = createMixedbreadSearchClient({
      client: { search },
      storeIdentifier: "docs",
    });
    expect((await client.search("angular"))[0].page.href).toBe(
      "/docs/introduction"
    );
  });

  it("exposes a Fetch request handler for Analog routes", async () => {
    const handler = createSearchRequestHandler({
      search: async () => [
        {
          excerpt: "",
          page: {
            body: "",
            data: {},
            description: "",
            href: "/docs/introduction",
            order: 1,
            section: "Docs",
            sectionOrder: 1,
            slug: "introduction",
            source: { attributes: {}, filename: "introduction.md" },
            title: "Introduction",
            toc: [],
          },
          score: 1,
        },
      ],
    });
    const response = await handler(
      new Request("https://docs.example.com/api/search?query=intro")
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toHaveLength(1);
  });
});
