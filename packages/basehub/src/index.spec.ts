import { describe, expect, it, vi } from "vitest";
import { createBaseHubSource, parseToc, verifyBaseHubWebhook } from "./index";

describe("BaseHub adapter", () => {
  it("parses nested rich-text table of contents", () => {
    const toc = parseToc({
      type: "orderedList",
      content: [
        {
          type: "listItem",
          content: [
            {
              type: "paragraph",
              content: [
                { text: "Install", marks: [{ type: "link", attrs: { href: "#install" } }] },
              ],
            },
            {
              type: "orderedList",
              content: [
                {
                  type: "listItem",
                  content: [
                    {
                      type: "paragraph",
                      content: [
                        { text: "Angular", marks: [{ type: "link", attrs: { href: "#angular" } }] },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });
    expect(toc).toEqual([
      { id: "install", level: 1, text: "Install" },
      { id: "angular", level: 2, text: "Angular" },
    ]);
  });

  it("matches the Fumadocs BaseHub parseToc contract", () => {
    const rendered: unknown[] = [];
    const toc = parseToc({
      node: [
        {
          type: "orderedList",
          content: [
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [
                    {
                      type: "span",
                      content: [
                        {
                          type: "text",
                          text: "External guide",
                          marks: [
                            { type: "bold" },
                            { type: "link", attrs: { href: "/guide/start" } },
                          ],
                        },
                        {
                          type: "text",
                          text: "API",
                          marks: [{ type: "link", attrs: { href: "#api" } }],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
      initialLevel: 2,
      render(node) {
        rendered.push(node);
        return node.text?.toUpperCase() ?? "";
      },
    });

    expect(toc).toEqual([
      { depth: 4, url: "/guide/start", title: "EXTERNAL GUIDE" },
      { depth: 4, url: "#api", title: "API" },
    ]);
    expect(rendered).toEqual([
      { type: "text", text: "External guide", marks: [{ type: "bold" }] },
      { type: "text", text: "API", marks: [] },
    ]);
  });

  it("only reads the first paragraph content branch like Fumadocs", () => {
    const toc = parseToc({
      node: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: "Included",
                marks: [{ type: "link", attrs: { href: "#included" } }],
              },
              {
                type: "text",
                text: "Ignored sibling",
                marks: [{ type: "link", attrs: { href: "#ignored" } }],
              },
            ],
          },
        ],
      },
      render: (node) => node.text,
    });

    expect(toc).toEqual([{ depth: 1, url: "#included", title: "Included" }]);
  });

  it("caches and invalidates fetched documents", async () => {
    const fetchPages = vi.fn(async () => [
      { id: "1", title: "Intro", slug: "intro", body: "Hello" },
    ]);
    const adapter = createBaseHubSource({ fetchPages });
    expect((await adapter.load()).getPage("intro")?.body).toBe("Hello");
    await adapter.load();
    expect(fetchPages).toHaveBeenCalledTimes(1);
    adapter.invalidate();
    await adapter.load();
    expect(fetchPages).toHaveBeenCalledTimes(2);
  });

  it("verifies signed webhook payloads", async () => {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode("secret"),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const digest = new Uint8Array(
      await crypto.subtle.sign("HMAC", key, new TextEncoder().encode("payload")),
    );
    const signature = [...digest].map((byte) => byte.toString(16).padStart(2, "0")).join("");
    expect(await verifyBaseHubWebhook("payload", `sha256=${signature}`, "secret")).toBe(true);
    expect(await verifyBaseHubWebhook("changed", signature, "secret")).toBe(false);
  });
});
