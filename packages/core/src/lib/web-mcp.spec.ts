import { registerWebMcpDocs } from "./web-mcp";

describe("WebMCP documentation bridge", () => {
  it("registers read-only documentation tools when the browser API is available", async () => {
    const tools = new Map<
      string,
      { execute: (args: Record<string, unknown>) => Promise<unknown> }
    >();
    const original = globalThis.document;
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: {
        modelContext: {
          registerTool(tool: {
            name: string;
            execute: (args: Record<string, unknown>) => Promise<unknown>;
          }) {
            tools.set(tool.name, tool);
          },
        },
      },
    });
    const manifest = {
      docs: [
        {
          description: "Analog configuration",
          title: "Angular setup",
          url: "https://docs.example.com/docs/setup",
        },
      ],
      name: "Docs",
      navigation: [
        { title: "Angular setup", url: "https://docs.example.com/docs/setup" },
      ],
      url: "https://docs.example.com",
    };
    const fetcher = vi.fn(async (url: string | URL | Request) =>
      String(url).endsWith("agent-readability.json")
        ? Response.json(manifest)
        : new Response("# Angular setup")
    );
    await expect(registerWebMcpDocs({ fetch: fetcher })).resolves.toBe(true);
    expect([...tools.keys()]).toEqual([
      "list_pages",
      "get_page",
      "search_docs",
      "get_navigation",
    ]);
    await expect(
      tools.get("search_docs")!.execute({ query: "analog" })
    ).resolves.toMatchObject({
      content: [
        expect.objectContaining({
          text: expect.stringContaining("Angular setup"),
        }),
      ],
    });
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: original,
    });
  });
});
