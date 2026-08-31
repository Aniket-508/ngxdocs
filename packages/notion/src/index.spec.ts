import { describe, expect, it, vi } from "vitest";

import {
  NotionRichText,
  blocksToStructuredData,
  blocksToToc,
  createNotion,
  createNotionFileHandler,
  createNotionFileUrlResolver,
  renderNotionBlocksToHtml,
} from "./index";
import type { NotionBlock, NotionClientLike } from "./index";

describe("Notion adapter", () => {
  it("paginates pages, hydrates child blocks, and creates a source", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({
        has_more: true,
        next_cursor: "next",
        results: [
          {
            id: "page",
            properties: {
              Name: { title: [{ plain_text: "Guide" }] },
              Slug: { rich_text: [{ plain_text: "guide" }] },
            },
          },
        ],
      })
      .mockResolvedValueOnce({
        has_more: false,
        results: [
          {
            id: "other",
            properties: { Name: { title: [{ plain_text: "API" }] } },
          },
        ],
      });
    const list = vi.fn(async ({ block_id }: { block_id: string }) => ({
      has_more: false,
      results:
        block_id === "page"
          ? [
              {
                has_children: true,
                heading_2: { rich_text: [{ plain_text: "Install" }] },
                id: "heading",
                type: "heading_2",
              },
            ]
          : (block_id === "heading"
            ? [
                {
                  id: "text",
                  type: "paragraph",
                  paragraph: { rich_text: [{ plain_text: "Nested" }] },
                },
              ]
            : []),
    }));
    const source = createNotion({
      client: {
        blocks: { children: { list } },
        dataSources: { query },
      } as NotionClientLike,
      dataSourceId: "db",
    });
    expect(await source.load()).toHaveLength(2);
    expect((await source.toDocsSource()).getPage("guide")?.toc[0].text).toBe(
      "Install"
    );
    const [virtual] = await source.dynamicSource({ baseDir: "notion" }).files();
    expect(virtual.path).toBe("notion/guide.mdx");
    expect(await virtual.data.structuredData()).toMatchObject({
      headings: [{ content: "Install", id: "heading" }],
    });
    expect(query).toHaveBeenCalledTimes(2);
  });

  it("renders common blocks and extracts headings", () => {
    const blocks = [
      {
        heading_2: { rich_text: [{ plain_text: "Angular & Analog" }] },
        id: "1",
        type: "heading_2",
      },
    ];
    expect(blocksToToc(blocks)).toEqual([
      { id: "angular-analog", level: 2, text: "Angular & Analog" },
    ]);
    expect(renderNotionBlocksToHtml(blocks)).toContain("Angular &amp; Analog");
    expect(blocksToStructuredData(blocks).headings[0]).toEqual({
      content: "Angular & Analog",
      id: "1",
    });
    expect(NotionRichText).toBeTypeOf("function");
  });

  it("proxies expiring files only after validating page ownership", async () => {
    const pageId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const blockId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
    const dataSourceId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
    const block: NotionBlock = {
      id: blockId,
      image: {
        file: {
          url: "https://files.notion-static.com/image?X-Amz-Signature=test",
        },
        type: "file",
      },
      parent: { page_id: pageId, type: "page_id" },
      type: "image",
    };
    const client = {
      blocks: {
        children: { list: vi.fn() },
        retrieve: vi.fn().mockResolvedValue(block),
      },
      dataSources: { query: vi.fn() },
      pages: {
        retrieve: vi.fn().mockResolvedValue({
          id: pageId,
          parent: { data_source_id: dataSourceId, type: "data_source_id" },
        }),
      },
    } as unknown as NotionClientLike;
    const notion = createNotion({ client, dataSourceId });
    const resolver = createNotionFileUrlResolver({ pageId });
    expect(resolver(block)).toBe(
      `/api/notion/file?block=${blockId}&page=${pageId}`
    );

    const response = await createNotionFileHandler(notion)(
      new Request(
        `https://docs.test/api/notion/file?page=${pageId}&block=${blockId}`
      )
    );
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toContain("notion-static.com");
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("rejects invalid file proxy requests and paths", async () => {
    const client = {
      blocks: { children: { list: vi.fn() } },
      dataSources: { query: vi.fn() },
    } as unknown as NotionClientLike;
    const handler = createNotionFileHandler(
      createNotion({ client, dataSourceId: "source" })
    );
    expect(
      (await handler(new Request("https://docs.test/api/notion/file"))).status
    ).toBe(400);
    expect(() =>
      createNotionFileUrlResolver({
        pageId: "page",
        path: "/api/notion/file?unsafe=1",
      })
    ).toThrow("cannot include a query or hash");
  });
});
