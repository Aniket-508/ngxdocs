import type { IncomingMessage, ServerResponse } from "node:http";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

export interface ManifestPage {
  readonly title: string;
  readonly description?: string;
  readonly url: string;
  readonly lastModified?: string;
  readonly locale?: string;
  readonly section?: string;
  readonly tags?: readonly string[];
}

export interface NgxdocsManifest {
  readonly name: string;
  readonly description?: string;
  readonly url: string;
  readonly docs: readonly ManifestPage[];
  readonly navigation: readonly {
    readonly title: string;
    readonly url: string;
  }[];
  readonly tools?: readonly {
    readonly name: string;
    readonly description: string;
    readonly endpoint: string;
  }[];
}

export interface NgxdocsMcpOptions {
  /** Absolute base URL of the deployed documentation site. */
  readonly baseUrl: string;
  /** Agent manifest path. Defaults to `/agent-readability.json`. */
  readonly manifestPath?: string;
  /** Cache lifetime for manifests and page Markdown. Defaults to 60 seconds. */
  readonly cacheTtlMs?: number;
  /** Maximum pages fetched for one full-text search. Defaults to 100. */
  readonly maxSearchPages?: number;
  readonly fetch?: typeof fetch;
  readonly userAgent?: string;
}

export interface NgxdocsSearchResult {
  readonly page: ManifestPage;
  readonly score: number;
  readonly excerpt?: string;
}

export interface NgxdocsMcpDiscovery {
  readonly name: string;
  readonly description: string;
  readonly endpoint: string;
  readonly transports: readonly ["streamable-http", "stdio"];
}

export interface NgxdocsMcpHttpOptions extends NgxdocsMcpOptions {
  /** Allowed browser origins. Empty means same-origin/non-browser clients only. */
  readonly allowedOrigins?: readonly string[];
}

interface CachedValue<T> {
  readonly expiresAt: number;
  readonly value: T;
}

function siteUrl(baseUrl: string, pathname: string): string {
  return new URL(pathname.replace(/^\//, ""), `${baseUrl.replace(/\/$/, "")}/`)
    .href;
}

function requestHeaders(options: NgxdocsMcpOptions): HeadersInit {
  return {
    accept: "text/markdown, application/json;q=0.9",
    "user-agent": options.userAgent ?? "@ngxdocs/mcp-server",
  };
}

export async function loadNgxdocsManifest(
  options: NgxdocsMcpOptions
): Promise<NgxdocsManifest> {
  const url = siteUrl(
    options.baseUrl,
    options.manifestPath ?? "/agent-readability.json"
  );
  const response = await (options.fetch ?? fetch)(url, {
    headers: requestHeaders(options),
  });
  if (!response.ok) {
    throw new Error(
      `Unable to load Ngxdocs manifest (${response.status}) from ${url}`
    );
  }
  return response.json() as Promise<NgxdocsManifest>;
}

function scoreText(
  value: string,
  terms: readonly string[],
  weight: number
): number {
  const normalized = value.toLocaleLowerCase();
  return terms.reduce((score, term) => {
    let cursor = 0;
    let count = 0;
    while ((cursor = normalized.indexOf(term, cursor)) !== -1 && count < 8) {
      score += weight;
      cursor += term.length;
      count += 1;
    }
    return score;
  }, 0);
}

function queryTerms(query: string): readonly string[] {
  return [
    ...new Set(
      query
        .toLocaleLowerCase()
        .split(/[^\p{L}\p{N}_-]+/u)
        .map((term) => term.trim())
        .filter(Boolean)
    ),
  ];
}

export function searchNgxdocsManifest(
  manifest: NgxdocsManifest,
  query: string
): readonly ManifestPage[] {
  const terms = queryTerms(query);
  if (terms.length === 0) {
    return manifest.docs;
  }
  return manifest.docs
    .map((page) => ({
      page,
      score:
        scoreText(page.title, terms, 12) +
        scoreText(page.description ?? "", terms, 5) +
        scoreText(page.section ?? "", terms, 3) +
        scoreText(page.tags?.join(" ") ?? "", terms, 3) +
        scoreText(page.url, terms, 2),
    }))
    .filter((entry) => entry.score > 0)
    .sort(
      (left, right) =>
        right.score - left.score ||
        left.page.title.localeCompare(right.page.title)
    )
    .map((entry) => entry.page);
}

function excerptFor(markdown: string, terms: readonly string[]): string {
  const plain = markdown
    .replaceAll(/```[\s\S]*?```/g, " ")
    .replaceAll(/<[^>]+>/g, " ")
    .replaceAll(/[#>*_~|`-]/g, " ")
    .replaceAll(/\s+/g, " ")
    .trim();
  const lower = plain.toLocaleLowerCase();
  const match = terms.reduce((best, term) => {
    const index = lower.indexOf(term);
    return index === -1 ? best : (best === -1 ? index : Math.min(best, index));
  }, -1);
  const start = Math.max(0, match - 80);
  const end = Math.min(plain.length, start + 260);
  return `${start > 0 ? "…" : ""}${plain.slice(start, end).trim()}${
    end < plain.length ? "…" : ""
  }`;
}

function createCachedLoaders(options: NgxdocsMcpOptions) {
  const ttl = options.cacheTtlMs ?? 60_000;
  let manifestCache: CachedValue<NgxdocsManifest> | undefined;
  const pageCache = new Map<string, CachedValue<string>>();

  const manifest = async (): Promise<NgxdocsManifest> => {
    if (manifestCache && manifestCache.expiresAt > Date.now()) {
      return manifestCache.value;
    }
    const value = await loadNgxdocsManifest(options);
    manifestCache = { expiresAt: Date.now() + ttl, value };
    return value;
  };

  const page = async (url: string): Promise<string> => {
    const cached = pageCache.get(url);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }
    const response = await (options.fetch ?? fetch)(url, {
      headers: requestHeaders(options),
    });
    if (!response.ok) {
      throw new Error(
        `Unable to load documentation page (${response.status}).`
      );
    }
    const value = await response.text();
    pageCache.set(url, { expiresAt: Date.now() + ttl, value });
    return value;
  };

  return { manifest, page };
}

function absolutePageUrl(
  page: ManifestPage,
  options: NgxdocsMcpOptions
): string {
  return siteUrl(options.baseUrl, page.url);
}

function resolveManifestPage(
  manifest: NgxdocsManifest,
  requestedUrl: string,
  options: NgxdocsMcpOptions
): { readonly page: ManifestPage; readonly url: string } | undefined {
  const normalized = siteUrl(options.baseUrl, requestedUrl);
  const page = manifest.docs.find(
    (candidate) => absolutePageUrl(candidate, options) === normalized
  );
  return page ? { page, url: normalized } : undefined;
}

async function mapConcurrent<T, R>(
  values: readonly T[],
  concurrency: number,
  map: (value: T) => Promise<R>
): Promise<R[]> {
  const results = Array.from<R>({ length: values.length });
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(concurrency, values.length) }, async () => {
      while (next < values.length) {
        const index = next;
        next += 1;
        results[index] = await map(values[index]);
      }
    })
  );
  return results;
}

function json(value: unknown) {
  return {
    content: [{ text: JSON.stringify(value, null, 2), type: "text" as const }],
  };
}

export function createNgxdocsMcpDiscovery(
  baseUrl: string,
  endpoint = "/mcp"
): NgxdocsMcpDiscovery {
  return {
    description: "Search and read this Ngxdocs documentation site.",
    endpoint: siteUrl(baseUrl, endpoint),
    name: "ngxdocs",
    transports: ["streamable-http", "stdio"],
  };
}

export function createNgxdocsMcpServer(options: NgxdocsMcpOptions): McpServer {
  const server = new McpServer({ name: "ngxdocs", version: "0.1.0" });
  const loaders = createCachedLoaders(options);

  server.registerResource(
    "ngxdocs-manifest",
    siteUrl(options.baseUrl, options.manifestPath ?? "/agent-readability.json"),
    {
      description: "Ngxdocs page and navigation manifest.",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [
        {
          mimeType: "application/json",
          text: JSON.stringify(await loaders.manifest(), null, 2),
          uri: uri.href,
        },
      ],
    })
  );

  server.registerTool(
    "list_pages",
    {
      description:
        "List documentation pages, optionally filtered by locale or section.",
      inputSchema: {
        locale: z.string().optional(),
        section: z.string().optional(),
      },
    },
    async ({ locale, section }) => {
      const pages = (await loaders.manifest()).docs.filter(
        (page) =>
          (!locale || page.locale === locale) &&
          (!section || page.section === section)
      );
      return json(pages);
    }
  );

  server.registerTool(
    "search_docs",
    {
      description: "Full-text search across documentation pages.",
      inputSchema: {
        limit: z.number().int().min(1).max(50).default(10),
        locale: z.string().optional(),
        query: z.string().min(1).describe("Documentation search query"),
        section: z.string().optional(),
      },
    },
    async ({ limit, locale, query, section }) => {
      const manifest = await loaders.manifest();
      const terms = queryTerms(query);
      const candidates = manifest.docs
        .filter(
          (page) =>
            (!locale || page.locale === locale) &&
            (!section || page.section === section)
        )
        .slice(0, options.maxSearchPages ?? 100);
      const results = await mapConcurrent(candidates, 8, async (page) => {
        const url = absolutePageUrl(page, options);
        try {
          const markdown = await loaders.page(url);
          return {
            excerpt: excerptFor(markdown, terms),
            page,
            score:
              scoreText(page.title, terms, 12) +
              scoreText(page.description ?? "", terms, 5) +
              scoreText(markdown, terms, 1),
          } satisfies NgxdocsSearchResult;
        } catch {
          return {
            page,
            score:
              scoreText(page.title, terms, 12) +
              scoreText(page.description ?? "", terms, 5),
          } satisfies NgxdocsSearchResult;
        }
      });
      return json(
        results
          .filter((result) => result.score > 0)
          .sort(
            (left, right) =>
              right.score - left.score ||
              left.page.title.localeCompare(right.page.title)
          )
          .slice(0, limit)
      );
    }
  );

  server.registerTool(
    "get_navigation",
    {
      description: "Get the documentation navigation structure.",
      inputSchema: {},
    },
    async () => json((await loaders.manifest()).navigation)
  );

  server.registerTool(
    "get_page",
    {
      description: "Read a manifest-listed documentation page as Markdown.",
      inputSchema: {
        url: z
          .string()
          .min(1)
          .describe("URL returned by list_pages or search_docs"),
      },
    },
    async ({ url }) => {
      const resolved = resolveManifestPage(
        await loaders.manifest(),
        url,
        options
      );
      if (!resolved) {
        throw new Error(
          "The requested URL is not present in the documentation manifest."
        );
      }
      return {
        content: [
          {
            text: await loaders.page(resolved.url),
            type: "text" as const,
          },
        ],
      };
    }
  );

  server.registerTool(
    "get_site_info",
    {
      description: "Get site metadata and MCP discovery information.",
      inputSchema: {},
    },
    async () => {
      const current = await loaders.manifest();
      return json({
        description: current.description,
        discovery: createNgxdocsMcpDiscovery(options.baseUrl),
        name: current.name,
        pageCount: current.docs.length,
        tools: current.tools,
        url: current.url,
      });
    }
  );
  return server;
}

function setCorsHeaders(
  request: IncomingMessage,
  response: ServerResponse,
  allowedOrigins: readonly string[]
): boolean {
  const { origin } = request.headers;
  if (!origin) {
    return true;
  }
  if (!allowedOrigins.includes(origin)) {
    response.statusCode = 403;
    response.end("Origin is not allowed");
    return false;
  }
  response.setHeader("access-control-allow-origin", origin);
  response.setHeader(
    "access-control-allow-headers",
    "content-type, mcp-session-id"
  );
  response.setHeader(
    "access-control-allow-methods",
    "GET, POST, DELETE, OPTIONS"
  );
  response.setHeader("vary", "origin");
  return true;
}

export function createNgxdocsMcpHttpHandler(options: NgxdocsMcpHttpOptions) {
  return async (
    request: IncomingMessage,
    response: ServerResponse,
    parsedBody?: unknown
  ): Promise<void> => {
    if (!setCorsHeaders(request, response, options.allowedOrigins ?? [])) {
      return;
    }
    if (request.method === "OPTIONS") {
      response.statusCode = 204;
      response.end();
      return;
    }

    const server = createNgxdocsMcpServer(options);
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });
    const close = () => {
      void transport.close();
      void server.close();
    };
    response.once("close", close);
    try {
      await server.connect(transport);
      await transport.handleRequest(request, response, parsedBody);
    } catch (error) {
      if (!response.headersSent) {
        response.statusCode = 500;
        response.setHeader("content-type", "application/json");
        response.end(
          JSON.stringify({
            error: error instanceof Error ? error.message : String(error),
          })
        );
      }
      close();
    }
  };
}

export async function startNgxdocsMcpServer(
  options: NgxdocsMcpOptions
): Promise<void> {
  const server = createNgxdocsMcpServer(options);
  await server.connect(new StdioServerTransport());
}
