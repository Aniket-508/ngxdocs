import { createNativeFlexSearchIndex } from "./platform";
import type { FlexSearchRecord } from "./platform";

export interface HighlightedText<Content = string> {
  type: "text" | "mark";
  content: Content;
}

export interface SortedResult<Content = string> {
  id: string;
  type: "page" | "heading" | "text";
  url: string;
  content: Content;
  breadcrumbs?: readonly string[];
  score?: number;
}

export function createContentHighlighter(query: string | RegExp) {
  const expression =
    typeof query === "string"
      ? new RegExp(`(${escapeRegex(query)})`, "ig")
      : query;
  return (content: string): HighlightedText[] =>
    content
      .split(expression)
      .filter(Boolean)
      .map((part) => ({
        content: part,
        type: expression.test(part) ? "mark" : "text",
      }));
}

export interface SearchQuery {
  query: string;
  limit?: number;
  locale?: string;
  tag?: string;
}

export interface SearchClient {
  search(query: SearchQuery): Promise<SortedResult[]>;
}

export interface SearchServer extends SearchClient {
  export?(): Promise<unknown>;
}

export function fetchClient(
  options: { url?: string; fetch?: typeof fetch; headers?: HeadersInit } = {}
): SearchClient {
  return {
    async search(query) {
      const url = new URL(
        options.url ?? "/api/search",
        globalThis.location?.origin ?? "http://localhost"
      );
      url.searchParams.set("query", query.query);
      if (query.limit) {
        url.searchParams.set("limit", String(query.limit));
      }
      if (query.locale) {
        url.searchParams.set("locale", query.locale);
      }
      const response = await (options.fetch ?? fetch)(url, {
        headers: options.headers,
      });
      if (!response.ok) {
        throw new Error(`Search request failed (${response.status})`);
      }
      return response.json() as Promise<SortedResult[]>;
    },
  };
}

export function flexsearchStaticClient(
  options: { records?: readonly FlexSearchRecord[] } = {}
): SearchClient {
  return createFlexSearchServer(options.records ?? []);
}

export function createFlexSearchServer(
  records: readonly FlexSearchRecord[]
): SearchServer {
  const index = createNativeFlexSearchIndex();
  for (const record of records) {
    index.add(record);
  }
  return {
    export: () => index.export(),
    async search(query) {
      const hits = await index.search(query.query, query);
      return hits.map((hit) => ({
        content: hit.title,
        id: hit.id,
        score: hit.score,
        type: "page",
        url: hit.url,
      }));
    },
  };
}

export function flexsearch(
  options: { indexes?: readonly FlexSearchRecord[] } = {}
): SearchServer {
  return createFlexSearchServer(options.indexes ?? []);
}

export function flexsearchI18n(
  options: { indexes?: readonly FlexSearchRecord[] } = {}
): SearchServer {
  return flexsearch(options);
}

export function flexsearchFromSource(source: {
  pages: readonly {
    slug: string;
    href: string;
    title: string;
    description?: string;
    body?: string;
  }[];
}): SearchServer {
  return createFlexSearchServer(
    source.pages.map((page) => ({
      content: page.body ?? "",
      description: page.description,
      id: page.slug,
      title: page.title,
      url: page.href,
    }))
  );
}

export function createEndpoint(server: SearchServer) {
  return async (request: Request): Promise<Response> => {
    const url = new URL(request.url);
    const query =
      url.searchParams.get("query") ?? url.searchParams.get("q") ?? "";
    const results = await server.search({
      limit: Number(url.searchParams.get("limit") ?? 20),
      locale: url.searchParams.get("locale") ?? undefined,
      query,
      tag: url.searchParams.get("tag") ?? undefined,
    });
    return Response.json(results, {
      headers: { "cache-control": "public, max-age=30" },
    });
  };
}

export interface RemoteSearchClientOptions {
  endpoint: string;
  apiKey?: string;
  indexName?: string;
  fetch?: typeof fetch;
}

export function remoteSearchClient(
  options: RemoteSearchClientOptions
): SearchClient {
  return fetchClient({
    fetch: options.fetch,
    headers: options.apiKey
      ? { authorization: `Bearer ${options.apiKey}` }
      : undefined,
    url: options.endpoint,
  });
}

export const algoliaClient = remoteSearchClient;
export const mixedbreadClient = remoteSearchClient;
export const oramaCloudClient = remoteSearchClient;
export const oramaCloudLegacyClient = remoteSearchClient;
export const oramaStaticClient = flexsearchStaticClient;

export interface SearchSyncAdapter<T = unknown> {
  replace(documents: readonly T[]): Promise<void>;
  configure?(settings: Record<string, unknown>): Promise<void>;
}

export async function syncSearchProvider<T>(
  adapter: SearchSyncAdapter<T>,
  options: { documents: readonly T[]; settings?: Record<string, unknown> }
): Promise<void> {
  if (options.settings) {
    await adapter.configure?.(options.settings);
  }
  await adapter.replace(options.documents);
}

export const sync = syncSearchProvider;
export const syncI18n = syncSearchProvider;

function escapeRegex(value: string): string {
  return value.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
}
