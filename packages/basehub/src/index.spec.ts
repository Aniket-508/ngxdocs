import { describe, expect, it, vi } from "vitest";

import { createBaseHubSource, parseToc, verifyBaseHubWebhook } from "./index";

describe("BaseHub adapter", () => {
  it("parses nested rich-text table of contents", () => {
    const toc = parseToc({
      content: [
        {
          content: [
            {
              content: [
                {
                  marks: [{ attrs: { href: "#install" }, type: "link" }],
                  text: "Install",
                },
              ],
              type: "paragraph",
            },
            {
              content: [
                {
                  content: [
                    {
                      content: [
                        {
                          marks: [
                            { attrs: { href: "#angular" }, type: "link" },
                          ],
                          text: "Angular",
                        },
                      ],
                      type: "paragraph",
                    },
                  ],
                  type: "listItem",
                },
              ],
              type: "orderedList",
            },
          ],
          type: "listItem",
        },
      ],
      type: "orderedList",
    });
    expect(toc).toEqual([
      { id: "install", level: 1, text: "Install" },
      { id: "angular", level: 2, text: "Angular" },
    ]);
  });

  it("matches the Fumadocs BaseHub parseToc contract", () => {
    const rendered: unknown[] = [];
    const toc = parseToc({
      initialLevel: 2,
      node: [
        {
          content: [
            {
              content: [
                {
                  content: [
                    {
                      content: [
                        {
                          marks: [
                            { type: "bold" },
                            { attrs: { href: "/guide/start" }, type: "link" },
                          ],
                          text: "External guide",
                          type: "text",
                        },
                        {
                          marks: [{ attrs: { href: "#api" }, type: "link" }],
                          text: "API",
                          type: "text",
                        },
                      ],
                      type: "span",
                    },
                  ],
                  type: "paragraph",
                },
              ],
              type: "listItem",
            },
          ],
          type: "orderedList",
        },
      ],
      render(node) {
        rendered.push(node);
        return node.text?.toUpperCase() ?? "";
      },
    });

    expect(toc).toEqual([
      { depth: 4, title: "EXTERNAL GUIDE", url: "/guide/start" },
      { depth: 4, title: "API", url: "#api" },
    ]);
    expect(rendered).toEqual([
      { marks: [{ type: "bold" }], text: "External guide", type: "text" },
      { marks: [], text: "API", type: "text" },
    ]);
  });

  it("only reads the first paragraph content branch like Fumadocs", () => {
    const toc = parseToc({
      node: {
        content: [
          {
            content: [
              {
                marks: [{ attrs: { href: "#included" }, type: "link" }],
                text: "Included",
                type: "text",
              },
              {
                marks: [{ attrs: { href: "#ignored" }, type: "link" }],
                text: "Ignored sibling",
                type: "text",
              },
            ],
            type: "paragraph",
          },
        ],
        type: "doc",
      },
      render: (node) => node.text,
    });

    expect(toc).toEqual([{ depth: 1, title: "Included", url: "#included" }]);
  });

  it("caches and invalidates fetched documents", async () => {
    const fetchPages = vi.fn(async () => [
      { body: "Hello", id: "1", slug: "intro", title: "Intro" },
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
      { hash: "SHA-256", name: "HMAC" },
      false,
      ["sign"]
    );
    const digest = new Uint8Array(
      await crypto.subtle.sign("HMAC", key, new TextEncoder().encode("payload"))
    );
    const signature = [...digest]
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
    expect(
      await verifyBaseHubWebhook("payload", `sha256=${signature}`, "secret")
    ).toBe(true);
    expect(await verifyBaseHubWebhook("changed", signature, "secret")).toBe(
      false
    );
  });
});
