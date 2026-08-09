import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createLocalSource } from "./index";
import type { ContentIntegration } from "./index";

interface Page {
  title: string;
  body: string;
}

interface Meta {
  title?: string;
}

describe("createLocalSource", () => {
  let dir = "";
  let parsed: string[] = [];

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "ngxdocs-local-content-"));
    await writeFile(join(dir, "index.md"), "Home");
    await writeFile(join(dir, "guide.md"), "Guide");
    await writeFile(join(dir, "meta.json"), '{"title":"Docs"}');
    parsed = [];
  });

  afterEach(async () => {
    await rm(dir, { force: true, recursive: true });
  });

  const integration = (): ContentIntegration<Page, Meta> => ({
    include: ["*.md", "*.json"],
    async parse(file) {
      parsed.push(file.path);
      if (file.path.endsWith(".json")) {
        return { data: JSON.parse(await file.read()) as Meta, type: "meta" };
      }
      return {
        data: { body: await file.read(), title: file.path.replace(".md", "") },
        type: "page",
      };
    },
  });

  it("scans pages and metadata through an integration", async () => {
    const result = await createLocalSource({
      dir,
      integration: integration(),
    }).staticSource();
    expect(
      result.files.map((file) => `${file.type}:${file.path}`).sort()
    ).toEqual(["meta:meta.json", "page:guide.md", "page:index.md"]);
  });

  it("caches parsed files and static source results", async () => {
    const source = createLocalSource({ dir, integration: integration() });
    const first = await source.staticSource();
    expect(await source.staticSource()).toBe(first);
    expect(parsed).toHaveLength(3);
  });

  it("invalidates only the changed parsed file", async () => {
    const source = createLocalSource({ dir, integration: integration() });
    await source.staticSource();
    parsed = [];
    source.invalidateFile("guide.md");
    await source.staticSource();
    expect(parsed).toEqual(["guide.md"]);
  });

  it("notifies dynamic subscribers", async () => {
    const source = createLocalSource({ dir, integration: integration() });
    const listener = vi.fn();
    const loader = { invalidate: vi.fn() };
    const dynamic = source.dynamicSource();
    dynamic.configure(loader);
    const unsubscribe = dynamic.subscribe(listener);
    source.invalidateFile("guide.md");
    expect(listener).toHaveBeenCalledOnce();
    expect(loader.invalidate).toHaveBeenCalledOnce();
    unsubscribe();
    source.invalidateAll();
    expect(listener).toHaveBeenCalledOnce();
  });

  it("supports virtual base directories and include overrides", async () => {
    const source = createLocalSource({
      dir,
      include: ["*.json"],
      integration: integration(),
    });
    const result = await source.staticSource({ baseDir: "docs" });
    expect(result.files.map((file) => file.path)).toEqual([
      join("docs", "meta.json"),
    ]);
  });
});
