import type { DocsPage, DocsSearchResult } from "ngxdocs-core";

const WORD_PATTERN = /[a-z\d]+/gi;

export interface SearchQueryOptions {
  limit?: number;
  locale?: string;
  tag?: string;
}

export interface SearchClient {
  search(
    query: string,
    options?: SearchQueryOptions
  ): Promise<readonly DocsSearchResult[]>;
}

export interface SearchIndex {
  readonly pages: readonly DocsPage[];
  search(
    query: string,
    options?: SearchQueryOptions
  ): readonly DocsSearchResult[];
}

export interface RemoteSearchRecord {
  id?: string;
  objectID?: string;
  url?: string;
  href?: string;
  title?: string;
  description?: string;
  content?: string;
  excerpt?: string;
  section?: string;
  locale?: string;
  score?: number;
  _score?: number;
  metadata?: Record<string, unknown>;
}

export interface AlgoliaSearchAdapterOptions<
  Hit extends RemoteSearchRecord = RemoteSearchRecord,
> {
  indexName: string;
  client: {
    searchSingleIndex<T>(request: {
      indexName: string;
      searchParams: { query: string; hitsPerPage?: number; filters?: string };
    }): Promise<{ hits: T[] }>;
  };
  mapHit?: (hit: Hit) => DocsSearchResult;
}

export interface OramaCloudSearchAdapterOptions<
  Hit extends RemoteSearchRecord = RemoteSearchRecord,
> {
  client: {
    search(request: {
      term: string;
      limit?: number;
      where?: Record<string, string | number | boolean>;
    }): Promise<{ hits: (Hit | { document: Hit; score?: number })[] }>;
  };
  params?: Record<string, string | number | boolean>;
  mapHit?: (hit: Hit, score?: number) => DocsSearchResult;
}

export interface MixedbreadSearchAdapterOptions<
  Hit extends RemoteSearchRecord = RemoteSearchRecord,
> {
  storeIdentifier: string;
  client: {
    search(request: {
      query: string;
      storeIdentifier: string;
      topK?: number;
      filters?: Record<string, string | number | boolean>;
    }): Promise<{ data?: Hit[]; hits?: Hit[] }>;
  };
  mapHit?: (hit: Hit) => DocsSearchResult;
}

export interface LocaleSearchIndex {
  readonly locales: readonly string[];
  search(
    query: string,
    options?: SearchQueryOptions
  ): readonly DocsSearchResult[];
}

export function createSearchIndex(pages: readonly DocsPage[]): SearchIndex {
  const documents = pages.filter(
    (page) => !page.data.hidden && !page.data.draft
  );
  return {
    pages: documents,
    search: (query, options) => searchDocs(documents, query, options?.limit),
  };
}

export function createStaticSearchClient(index: SearchIndex): SearchClient {
  return {
    search: async (query, options) => index.search(query, options),
  };
}

/** SDK-compatible Algolia adapter without coupling ngxdocs to a specific Algolia SDK version. */
export function createAlgoliaSearchClient<
  Hit extends RemoteSearchRecord = RemoteSearchRecord,
>(options: AlgoliaSearchAdapterOptions<Hit>): SearchClient {
  return {
    async search(query, queryOptions) {
      const filters = [
        queryOptions?.locale
          ? `locale:${escapeFilterValue(queryOptions.locale)}`
          : "",
        queryOptions?.tag ? `tag:${escapeFilterValue(queryOptions.tag)}` : "",
      ]
        .filter(Boolean)
        .join(" AND ");
      const response = await options.client.searchSingleIndex<Hit>({
        indexName: options.indexName,
        searchParams: {
          hitsPerPage: queryOptions?.limit,
          query,
          ...(filters ? { filters } : {}),
        },
      });
      return response.hits.map((hit) =>
        options.mapHit ? options.mapHit(hit) : remoteRecordToResult(hit)
      );
    },
  };
}

/** SDK-compatible Orama Cloud adapter. */
export function createOramaCloudSearchClient<
  Hit extends RemoteSearchRecord = RemoteSearchRecord,
>(options: OramaCloudSearchAdapterOptions<Hit>): SearchClient {
  return {
    async search(query, queryOptions) {
      const where = {
        ...options.params,
        ...(queryOptions?.locale ? { locale: queryOptions.locale } : {}),
        ...(queryOptions?.tag ? { tag: queryOptions.tag } : {}),
      };
      const response = await options.client.search({
        limit: queryOptions?.limit,
        term: query,
        ...(Object.keys(where).length ? { where } : {}),
      });
      return response.hits.map((entry) => {
        const wrapped = "document" in entry;
        const hit = (wrapped ? entry.document : entry) as Hit;
        const score = wrapped ? entry.score : (hit.score ?? hit._score);
        return options.mapHit
          ? options.mapHit(hit, score)
          : remoteRecordToResult(hit, score);
      });
    },
  };
}

/** SDK-compatible Mixedbread semantic search adapter. */
export function createMixedbreadSearchClient<
  Hit extends RemoteSearchRecord = RemoteSearchRecord,
>(options: MixedbreadSearchAdapterOptions<Hit>): SearchClient {
  return {
    async search(query, queryOptions) {
      const filters = {
        ...(queryOptions?.locale ? { locale: queryOptions.locale } : {}),
        ...(queryOptions?.tag ? { tag: queryOptions.tag } : {}),
      };
      const response = await options.client.search({
        query,
        storeIdentifier: options.storeIdentifier,
        topK: queryOptions?.limit,
        ...(Object.keys(filters).length ? { filters } : {}),
      });
      return (response.data ?? response.hits ?? []).map((hit) =>
        options.mapHit ? options.mapHit(hit) : remoteRecordToResult(hit)
      );
    },
  };
}

/**
 * Locale-aware in-memory server with the same entry point as Fumadocs'
 * FlexSearch integration. Applications can swap the implementation while
 * preserving the SearchClient contract.
 */
export function createFlexSearchServer(
  pages: readonly DocsPage[],
  options: {
    localeOf?: (page: DocsPage) => string;
    defaultLocale?: string;
  } = {}
): LocaleSearchIndex {
  const defaultLocale = options.defaultLocale ?? "en";
  const byLocale = new Map<string, SearchIndex>();
  for (const page of pages) {
    const locale =
      options.localeOf?.(page) ?? String(page.data["locale"] ?? defaultLocale);
    const current = byLocale.get(locale)?.pages ?? [];
    byLocale.set(locale, createSearchIndex([...current, page]));
  }
  return {
    locales: [...byLocale.keys()].sort(),
    search(query, queryOptions) {
      const selected = queryOptions?.locale
        ? byLocale.get(queryOptions.locale)
        : byLocale.get(defaultLocale);
      return selected?.search(query, queryOptions) ?? [];
    },
  };
}

/** Creates a standards-based request handler suitable for an Analog API route. */
export function createSearchRequestHandler(client: SearchClient) {
  return async (request: Request): Promise<Response> => {
    const url = new URL(request.url);
    const query =
      url.searchParams.get("query") ?? url.searchParams.get("q") ?? "";
    if (!query.trim()) {
      return Response.json([]);
    }
    const limitValue = Number(url.searchParams.get("limit"));
    const results = await client.search(query, {
      limit:
        Number.isFinite(limitValue) && limitValue > 0 ? limitValue : undefined,
      locale: url.searchParams.get("locale") ?? undefined,
      tag: url.searchParams.get("tag") ?? undefined,
    });
    return Response.json(results);
  };
}

export function createFetchSearchClient(
  endpoint: string,
  fetcher: typeof fetch = fetch
): SearchClient {
  return {
    async search(query, options) {
      const url = new URL(endpoint, "http://ngxdocs.local");
      url.searchParams.set("query", query);
      if (options?.locale) {
        url.searchParams.set("locale", options.locale);
      }
      if (options?.tag) {
        url.searchParams.set("tag", options.tag);
      }
      if (options?.limit) {
        url.searchParams.set("limit", String(options.limit));
      }
      const requestUrl = /^https?:/.test(endpoint)
        ? url.toString()
        : url.pathname + url.search;
      const response = await fetcher(requestUrl);
      if (!response.ok) {
        throw new Error(`Search request failed with ${response.status}`);
      }
      return (await response.json()) as DocsSearchResult[];
    },
  };
}

export function searchDocs(
  pages: readonly DocsPage[],
  query: string,
  limit = 8
): DocsSearchResult[] {
  const terms = query.toLowerCase().match(WORD_PATTERN) ?? [];
  if (terms.length === 0) {
    return [];
  }

  return pages
    .map((page): DocsSearchResult | null => {
      const title = page.title.toLowerCase();
      const description = page.description.toLowerCase();
      const plainBody = stripMarkup(page.body);
      const body = plainBody.toLowerCase();
      let score = 0;
      for (const term of terms) {
        if (title === term) {
          score += 80;
        } else if (title.startsWith(term)) {
          score += 45;
        } else if (title.includes(term)) {
          score += 30;
        } else if (sharesWordPrefix(title, term)) {
          score += 18;
        }
        if (description.includes(term)) {
          score += 10;
        }
        if (body.includes(term)) {
          score += 3;
        }
      }
      if (score === 0) {
        return null;
      }
      return { excerpt: excerptFor(plainBody, terms), page, score };
    })
    .filter((result): result is DocsSearchResult => result !== null)
    .sort(
      (a, b) => b.score - a.score || a.page.title.localeCompare(b.page.title)
    )
    .slice(0, limit);
}

export function currentLocaleFromPath(
  pathname: string,
  indexedLocales: ReadonlySet<string>,
  defaultLocale: string
): string {
  const first = pathname.split("?")[0].split("/").filter(Boolean)[0];
  return first && indexedLocales.has(first) ? first : defaultLocale;
}

export function localizeHitUrl(
  url: string,
  currentLocale: string,
  indexedLocales: ReadonlySet<string>,
  defaultLocale: string
): string {
  let path: string;
  let suffix = "";
  try {
    const parsed = new URL(url);
    path = parsed.pathname;
    suffix = parsed.search + parsed.hash;
  } catch {
    path = url;
  }
  const locales = [...indexedLocales].map(escapeRegExp).join("|");
  const stripped = locales
    ? path.replace(new RegExp(`^/(${locales})(/|$)`), "/")
    : path;
  const prefixed =
    currentLocale === defaultLocale ? stripped : `/${currentLocale}${stripped}`;
  return prefixed + suffix;
}

export function sharesWordPrefix(value: string, term: string): boolean {
  if (term.length < 4) {
    return false;
  }
  const prefix = term.slice(0, 4).toLowerCase();
  return (value.toLowerCase().match(WORD_PATTERN) ?? []).some(
    (word) => word.length >= 4 && word.slice(0, 4) === prefix
  );
}

export function stripMarkup(value: string): string {
  return value
    .replace(/^---[\s\S]*?---/m, "")
    .replaceAll(/```[\s\S]*?```/g, " ")
    .replaceAll(/<[^>]+>/g, " ")
    .replaceAll(/[#>*_~|`-]/g, " ")
    .replaceAll(/\s+/g, " ")
    .trim();
}

export function remoteRecordToResult(
  record: RemoteSearchRecord,
  score?: number
): DocsSearchResult {
  const metadata = record.metadata ?? {};
  const href =
    stringValue(
      record.href ?? record.url ?? metadata["href"] ?? metadata["url"]
    ) || "/docs";
  const title = stringValue(record.title ?? metadata["title"]) || "Untitled";
  const description = stringValue(
    record.description ?? metadata["description"]
  );
  const body = stringValue(record.content ?? metadata["content"]);
  const section =
    stringValue(record.section ?? metadata["section"]) || "Documentation";
  const slug = href
    .replace(/^https?:\/\/[^/]+/, "")
    .replace(/^\/(?:[^/]+\/)?docs\//, "");
  return {
    excerpt:
      stringValue(record.excerpt ?? metadata["excerpt"]) ||
      excerptFor(body, []),
    page: {
      body,
      data: {
        locale: record.locale ?? metadata["locale"],
        remoteId: record.id ?? record.objectID ?? metadata["id"],
      },
      description,
      href,
      order: 100,
      section,
      sectionOrder: 100,
      slug,
      source: {
        attributes: { description, section, title },
        filename: `${slug || "index"}.md`,
      },
      title,
      toc: [],
    },
    score: score ?? record.score ?? record._score ?? 1,
  };
}

function excerptFor(body: string, terms: readonly string[]): string {
  const lower = body.toLowerCase();
  const match = terms.reduce((best, term) => {
    const index = lower.indexOf(term);
    return index === -1 ? best : best < 0 ? index : Math.min(best, index);
  }, -1);
  const start = Math.max(0, match - 45);
  const end = Math.min(body.length, start + 145);
  return `${start > 0 ? "…" : ""}${body.slice(start, end).trim()}${end < body.length ? "…" : ""}`;
}

function escapeRegExp(value: string): string {
  return value.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
}

function escapeFilterValue(value: string): string {
  return /[\s:"']/u.test(value) ? JSON.stringify(value) : value;
}

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}
