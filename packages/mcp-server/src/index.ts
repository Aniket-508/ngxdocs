import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

export interface ManifestPage {
  readonly title: string;
  readonly description?: string;
  readonly url: string;
  readonly lastModified?: string;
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
  /** Agent manifest path. Defaults to /agent-readability.json. */
  readonly manifestPath?: string;
  readonly fetch?: typeof fetch;
}

function siteUrl(baseUrl: string, pathname: string): string {
  return new URL(pathname.replace(/^\//, ""), `${baseUrl.replace(/\/$/, "")}/`)
    .href;
}

export async function loadNgxdocsManifest(
  options: NgxdocsMcpOptions
): Promise<NgxdocsManifest> {
  const url = siteUrl(
    options.baseUrl,
    options.manifestPath ?? "/agent-readability.json"
  );
  const response = await (options.fetch ?? fetch)(url);
  if (!response.ok) {
    throw new Error(
      `Unable to load ngxdocs manifest (${response.status}) from ${url}`
    );
  }
  return response.json() as Promise<NgxdocsManifest>;
}

export function searchNgxdocsManifest(
  manifest: NgxdocsManifest,
  query: string
): readonly ManifestPage[] {
  const normalized = query.trim().toLocaleLowerCase();
  if (!normalized) {
    return manifest.docs;
  }
  return manifest.docs.filter((page) =>
    `${page.title} ${page.description ?? ""}`
      .toLocaleLowerCase()
      .includes(normalized)
  );
}

function json(value: unknown) {
  return {
    content: [{ text: JSON.stringify(value, null, 2), type: "text" as const }],
  };
}

export function createNgxdocsMcpServer(options: NgxdocsMcpOptions): McpServer {
  const server = new McpServer({ name: "ngxdocs", version: "0.1.0" });
  const manifest = () => loadNgxdocsManifest(options);

  server.registerTool(
    "list_pages",
    { description: "List all documentation pages.", inputSchema: {} },
    async () => json((await manifest()).docs)
  );
  server.registerTool(
    "search_docs",
    {
      description: "Search documentation titles and descriptions.",
      inputSchema: {
        query: z.string().describe("Case-insensitive documentation query"),
      },
    },
    async ({ query }) => json(searchNgxdocsManifest(await manifest(), query))
  );
  server.registerTool(
    "get_navigation",
    {
      description: "Get the documentation navigation structure.",
      inputSchema: {},
    },
    async () => json((await manifest()).navigation)
  );
  server.registerTool(
    "get_page",
    {
      description: "Read a documentation page as Markdown.",
      inputSchema: {
        url: z.url().describe("URL returned by list_pages or search_docs"),
      },
    },
    async ({ url }) => {
      const current = await manifest();
      if (!current.docs.some((page) => page.url === url)) {
        throw new Error(
          "The requested URL is not present in the documentation manifest."
        );
      }
      const response = await (options.fetch ?? fetch)(url, {
        headers: { accept: "text/markdown" },
      });
      if (!response.ok) {
        throw new Error(
          `Unable to load documentation page (${response.status}).`
        );
      }
      return {
        content: [{ text: await response.text(), type: "text" as const }],
      };
    }
  );
  server.registerTool(
    "get_site_info",
    {
      description: "Get documentation metadata and tool discovery information.",
      inputSchema: {},
    },
    async () => {
      const current = await manifest();
      return json({
        description: current.description,
        name: current.name,
        pageCount: current.docs.length,
        tools: current.tools,
        url: current.url,
      });
    }
  );
  return server;
}

export async function startNgxdocsMcpServer(
  options: NgxdocsMcpOptions
): Promise<void> {
  const server = createNgxdocsMcpServer(options);
  await server.connect(new StdioServerTransport());
}
