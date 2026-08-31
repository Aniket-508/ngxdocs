export interface AgentManifestPage {
  readonly title: string;
  readonly description?: string;
  readonly url: string;
  readonly lastModified?: string;
}

export interface AgentManifestNavigationItem {
  readonly title: string;
  readonly url: string;
}

export interface AgentReadabilityManifest {
  readonly name: string;
  readonly description?: string;
  readonly url: string;
  readonly docs: readonly AgentManifestPage[];
  readonly navigation: readonly AgentManifestNavigationItem[];
  readonly tools?: readonly {
    readonly name: string;
    readonly description: string;
    readonly endpoint: string;
  }[];
}

interface WebMcpResult {
  content: { type: "text"; text: string }[];
}

interface WebMcpTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute(args: Record<string, unknown>): Promise<WebMcpResult>;
}

interface ModelContext {
  registerTool(
    tool: WebMcpTool,
    options?: { signal?: AbortSignal }
  ): Promise<void> | void;
}

declare global {
  interface Document {
    modelContext?: ModelContext;
  }
}

export interface WebMcpDocsOptions {
  manifestUrl?: string;
  fetch?: typeof fetch;
  signal?: AbortSignal;
}

export async function registerWebMcpDocs(
  options: WebMcpDocsOptions = {}
): Promise<boolean> {
  if (typeof document === "undefined" || !document.modelContext) {
    return false;
  }
  const fetcher = options.fetch ?? fetch;
  const manifestUrl = options.manifestUrl ?? "/agent-readability.json";
  let manifestPromise: Promise<AgentReadabilityManifest> | undefined;
  const manifest = () =>
    (manifestPromise ??= fetcher(manifestUrl).then(async (response) => {
      if (!response.ok) {
        throw new Error(
          `Unable to load the Ngxdocs agent manifest (${response.status}).`
        );
      }
      return response.json() as Promise<AgentReadabilityManifest>;
    }));
  const text = (value: unknown): WebMcpResult => ({
    content: [
      {
        text: typeof value === "string" ? value : JSON.stringify(value),
        type: "text",
      },
    ],
  });
  const register = (tool: WebMcpTool) =>
    document.modelContext!.registerTool(tool, { signal: options.signal });

  await Promise.all([
    register({
      description: "List every page in this documentation site.",
      execute: async () => text((await manifest()).docs),
      inputSchema: { properties: {}, type: "object" },
      name: "list_pages",
    }),
    register({
      description: "Read a documentation page as Markdown.",
      execute: async ({ url }) => {
        if (typeof url !== "string") {
          throw new TypeError("url must be a string");
        }
        const response = await fetcher(url, {
          headers: { accept: "text/markdown" },
        });
        if (!response.ok) {
          throw new Error(
            `Unable to load documentation page (${response.status}).`
          );
        }
        return text(await response.text());
      },
      inputSchema: {
        properties: {
          url: {
            description: "Absolute documentation page URL.",
            type: "string",
          },
        },
        required: ["url"],
        type: "object",
      },
      name: "get_page",
    }),
    register({
      description: "Search documentation page titles and descriptions.",
      execute: async ({ query }) => {
        if (typeof query !== "string") {
          throw new TypeError("query must be a string");
        }
        const normalized = query.toLocaleLowerCase();
        return text(
          (await manifest()).docs.filter((page) =>
            `${page.title} ${page.description ?? ""}`
              .toLocaleLowerCase()
              .includes(normalized)
          )
        );
      },
      inputSchema: {
        properties: {
          query: {
            description: "Case-insensitive search query.",
            type: "string",
          },
        },
        required: ["query"],
        type: "object",
      },
      name: "search_docs",
    }),
    register({
      description: "Get the documentation navigation structure.",
      execute: async () => text((await manifest()).navigation),
      inputSchema: { properties: {}, type: "object" },
      name: "get_navigation",
    }),
  ]);
  return true;
}
