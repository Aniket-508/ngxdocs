import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import {
  createAlgoliaSearchClient,
  createFlexSearchServer,
  createMixedbreadSearchClient,
  createOramaCloudSearchClient,
  type RemoteSearchRecord,
} from "ngxdocs-search";
import { DocSeo } from "../../../seo";

const hit: RemoteSearchRecord = {
  id: "search",
  url: "/docs/guides/search",
  title: "Search",
  description: "Search provider integration",
  content: "Algolia Orama Cloud Mixedbread FlexSearch",
  score: 1,
};

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="search-provider-page" data-search-providers>
      <header>
        <p>Search</p>
        <h1>One contract, four search engines</h1>
        <p>
          Provider SDKs stay optional while every result is normalized for the Angular search UI.
        </p>
      </header>
      <div class="provider-grid">
        @for (provider of providers(); track provider.name) {
          <section>
            <h2>{{ provider.name }}</h2>
            <p>{{ provider.mode }}</p>
            <code>{{ provider.result }}</code>
          </section>
        }
      </div>
    </article>
  `,
  styles: `
    :host {
      display: block;
    }
    .search-provider-page {
      display: grid;
      gap: 2rem;
      padding-block: 1rem;
    }
    header > p:first-child {
      color: var(--brand);
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
    }
    .provider-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
      gap: 1rem;
    }
    section {
      border: 1px solid var(--border);
      border-radius: 0.75rem;
      padding: 1rem;
    }
    section p {
      color: var(--fg-muted);
    }
  `,
})
export default class SearchProvidersPage {
  readonly providers = signal([
    { name: "Algolia", mode: "Hosted keyword search", result: "ready" },
    { name: "Orama Cloud", mode: "Hosted hybrid search", result: "ready" },
    { name: "Mixedbread", mode: "Semantic search", result: "ready" },
    { name: "FlexSearch", mode: "Localized in-memory search", result: "ready" },
  ]);

  constructor() {
    const algolia = createAlgoliaSearchClient({
      indexName: "docs",
      client: { searchSingleIndex: async <T>() => ({ hits: [hit as T] }) },
    });
    const orama = createOramaCloudSearchClient({
      client: { search: async () => ({ hits: [{ document: hit, score: 1 }] }) },
    });
    const mixedbread = createMixedbreadSearchClient({
      storeIdentifier: "docs",
      client: { search: async () => ({ data: [hit] }) },
    });
    const flex = createFlexSearchServer([
      {
        title: "Search",
        description: "Provider integrations",
        slug: "guides/search",
        href: "/docs/guides/search",
        section: "Guides",
        sectionOrder: 1,
        order: 1,
        body: hit.content ?? "",
        toc: [],
        data: { locale: "en" },
        source: { filename: "search.md", attributes: {} },
      },
    ]);

    void Promise.all([
      algolia.search("search"),
      orama.search("search"),
      mixedbread.search("search"),
    ]).then(([algoliaResults, oramaResults, mixedbreadResults]) => {
      this.providers.update((rows) =>
        rows.map((row) => ({
          ...row,
          result:
            row.name === "Algolia"
              ? `${algoliaResults.length} result`
              : row.name === "Orama Cloud"
                ? `${oramaResults.length} result`
                : row.name === "Mixedbread"
                  ? `${mixedbreadResults.length} result`
                  : `${flex.search("search", { locale: "en" }).length} result`,
        })),
      );
    });

    inject(DocSeo).apply(
      "guides/search",
      {
        title: "Search providers",
        description: "Local, Algolia, Orama Cloud, and Mixedbread search adapters.",
      },
      null,
    );
  }
}
