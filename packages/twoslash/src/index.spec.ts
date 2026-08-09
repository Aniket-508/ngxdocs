import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { codeToHtml } from "shiki";
import { describe, expect, it } from "vitest";

import { createFileSystemTypesCache } from "../cache-fs/src/index";
import { analyzeTwoslash, transformerTwoslash } from "./index";

describe("ngxdocs Twoslash", () => {
  it("keeps the standalone TypeScript analyzer as an additional API", () => {
    const result = analyzeTwoslash(
      'const greeting = "hello" as const\n//    ^?\nconst count: number = "bad"'
    );
    expect(result.queries[0]?.text).toContain("greeting");
    expect(result.queries[0]?.text).toContain('"hello"');
    expect(result.diagnostics).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ category: "error", code: 2322 }),
      ])
    );
    expect(result.code).not.toContain("^?");
  });

  it("uses the official rich Shiki renderer with explicit Twoslash activation", async () => {
    const html = await codeToHtml(
      'const framework = "Angular" as const\n//    ^?',
      {
        lang: "ts",
        meta: { __raw: "twoslash" },
        theme: "github-light",
        transformers: [transformerTwoslash()],
      }
    );

    expect(html).toContain("twoslash");
    expect(html).toContain("Popup");
    expect(html).toContain("PopupTrigger");
    expect(html).toContain("PopupContent");
    expect(html).toContain("Angular");
  });

  it("does not run without the explicit `twoslash` code-block trigger", async () => {
    const html = await codeToHtml(
      'const framework = "Angular" as const\n//    ^?',
      {
        lang: "ts",
        theme: "github-light",
        transformers: [transformerTwoslash()],
      }
    );

    expect(html).not.toContain("PopupTrigger");
  });

  it("provides the reference-compatible persistent filesystem cache", async () => {
    const directory = await mkdtemp(join(tmpdir(), "ngxdocs-twoslash-"));
    try {
      const cache = createFileSystemTypesCache({ cwd: directory });
      cache.init?.();
      const result = {
        code: "const n = 1",
        nodes: [],
      } as never;
      cache.write("const n = 1", result);
      expect(cache.read("const n = 1")).toEqual(result);
      expect(cache.read("missing")).toBeNull();
    } finally {
      await rm(directory, { force: true, recursive: true });
    }
  });
});
