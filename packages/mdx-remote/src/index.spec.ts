import "@angular/compiler";
import { describe, expect, it, vi } from "vitest";

import {
  RemoteMdxCache,
  compileMDX,
  compileRemoteMdxRuntime,
  createCompiler,
  executeMdx,
  executeMdxSync,
  fetchRemoteMdx,
  parseFrontmatter,
  pluginOption,
} from "./index";

describe("remote MDX", () => {
  it("compiles frontmatter, body, and table of contents", () => {
    const result = compileMDX({
      filePath: "remote.mdx",
      source: "---\ntitle: Remote\n---\n## First\n\nHello **world**.",
    });
    expect(result.frontmatter.title).toBe("Remote");
    expect(result.compiled).toContain("<strong>world</strong>");
    expect(result.toc[0]).toMatchObject({ id: "first", level: 2 });
  });

  it("reuses compiler defaults", () => {
    const compiler = createCompiler({
      validateFrontmatter(value) {
        return { ...(value as object), section: "Remote" };
      },
    });
    expect(
      compiler.compile({ source: "---\ntitle: Page\n---\nBody" }).frontmatter
        .section
    ).toBe("Remote");
  });

  it("exposes compileFile, render, body, vfile, and skipRender behavior", async () => {
    const compiler = createCompiler();
    const result = compiler.compile({ source: "## Runtime body" });
    expect(result.body()).toContain("Runtime body");
    expect(String(result.vfile)).toBe(result.compiled);
    expect((await compiler.render(result.compiled)).default()).toContain(
      "Runtime body"
    );
    expect(
      (await compiler.compileFile({ path: "file.mdx", value: "# File" })).path
    ).toBe("file.mdx");
    expect(() =>
      compiler.compile({ skipRender: true, source: "Body" }).body()
    ).toThrow(/skipRender/);
  });

  it("fetches and caches remote documents", async () => {
    const fetcher = vi.fn(
      async () =>
        new Response("---\ntitle: Cached\n---\nBody", {
          headers: { etag: '"v1"' },
        })
    );
    const cache = new RemoteMdxCache();
    const first = await fetchRemoteMdx("https://example.com/page.mdx", {
      cache,
      fetch: fetcher,
    });
    const second = await fetchRemoteMdx("https://example.com/page.mdx", {
      cache,
      fetch: fetcher,
    });
    expect(second).toBe(first);
    expect(fetcher).toHaveBeenCalledOnce();
  });

  it("uses conditional requests after cache expiry", async () => {
    const cache = new RemoteMdxCache();
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        new Response("---\ntitle: Cached\n---\nBody", {
          headers: { etag: '"v1"' },
        })
      )
      .mockResolvedValueOnce(new Response(null, { status: 304 }));
    const first = await fetchRemoteMdx("https://example.com/page.mdx", {
      cache,
      fetch: fetcher,
      ttlMs: -1,
    });
    const second = await fetchRemoteMdx("https://example.com/page.mdx", {
      cache,
      fetch: fetcher,
      ttlMs: 1,
    });
    expect(second).toBe(first);
    const headers = fetcher.mock.calls[1][1]?.headers as Headers;
    expect(headers.get("If-None-Match")).toBe('"v1"');
  });

  it("executes remote ESM scope, component mappings, and remark/rehype pipelines", async () => {
    const result = await compileRemoteMdxRuntime({
      runtime: {
        components: { Badge: class Badge {} },
        rehypePlugins: [{ name: "rehype", transform: (value) => value }],
        remarkPlugins: [{ name: "remark", transform: (value) => value }],
      },
      source:
        '---\ntitle: Runtime\n---\nexport const framework = "Angular";\n\n<Badge label={framework} />',
    });
    expect(result.runtime.exports["framework"]).toBe("Angular");
    expect(result.runtime.segments).toContainEqual({
      children: undefined,
      inputs: { label: "Angular" },
      kind: "component",
      name: "Badge",
    });
  });

  it("matches the frontmatter and plugin utility contracts", () => {
    expect(parseFrontmatter("---\ntitle: Parsed\n---\nBody")).toEqual({
      content: "Body",
      frontmatter: { title: "Parsed" },
    });
    expect(
      pluginOption((plugins) => ["first", null, ...plugins], ["last"])
    ).toEqual(["first", "last"]);
    expect(
      pluginOption(
        (plugins) => plugins,
        (plugins) => [...plugins, "custom"]
      )
    ).toEqual(["custom"]);
  });

  it("executes compiled function bodies through async and sync client APIs", async () => {
    const compiled =
      "return { default: () => framework, toc: [{ url: '#intro' }] };";
    expect(
      (await executeMdx(compiled, { framework: "Angular" })).default()
    ).toBe("Angular");
    expect(
      executeMdxSync(compiled, { scope: { framework: "Analog" } }).default()
    ).toBe("Analog");
    const client = await import("../client/src/index");
    expect(client.executeMdx).toBe(executeMdx);
  });
});
