import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { getConfig, ngxdocsVitePlugin } from "./index.js";

describe("@ngxdocs/vite", () => {
  it("produces dependency-aware Vite and Analog SSR configuration", async () => {
    const root = await mkdtemp(join(tmpdir(), "ngxdocs-vite-"));
    await mkdir(join(root, "apps", "docs"), { recursive: true });
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({
        dependencies: {
          "@angular/core": "22",
          "@ngxdocs/content": "0.1.0",
          "ngxdocs-ui": "0.1.0",
        },
        devDependencies: { rxjs: "7" },
        peerDependencies: { "ngxdocs-peer-only": "0.1.0" },
      })
    );
    await expect(
      getConfig({ root: join(root, "apps", "docs") })
    ).resolves.toEqual({
      optimizeDeps: {
        exclude: ["@ngxdocs/content", "ngxdocs-ui"],
        include: [],
      },
      resolve: { dedupe: ["@angular/core", "rxjs"] },
      ssr: { noExternal: ["@ngxdocs/content", "ngxdocs-ui"] },
    });
  });

  it("returns an empty Angular/Vite config when no package.json is reachable", async () => {
    const root = await mkdtemp(join(tmpdir(), "ngxdocs-vite-empty-"));
    const isolated = join(root, "nested");
    await mkdir(isolated);

    await expect(getConfig({ root: isolated })).resolves.toEqual({
      optimizeDeps: { exclude: [], include: [] },
      resolve: { dedupe: [] },
      ssr: { noExternal: [] },
    });
  });

  it("creates manifest, sitemap, llms, robots, and broken-link plugins", async () => {
    const root = await mkdtemp(join(tmpdir(), "ngxdocs-vite-suite-"));
    const contentDir = join(root, "content");
    await mkdir(contentDir);
    await writeFile(
      join(contentDir, "intro.md"),
      "---\ntitle: Intro\n---\n\nHello"
    );
    await writeFile(
      join(root, "package.json"),
      '{"dependencies":{"ngxdocs-core":"0.1.0"}}'
    );
    const plugins = ngxdocsVitePlugin({
      contentDir,
      distDir: join(root, "dist"),
      packageJsonPath: join(root, "package.json"),
      siteName: "Example",
      siteUrl: "https://example.com",
    });
    expect(plugins.map(({ name }) => name)).toEqual([
      "ngxdocs:vite-data",
      "ngxdocs:sitemap",
      "ngxdocs:llms-txt",
      "ngxdocs:robots-txt",
      "ngxdocs:broken-links",
    ]);

    const manifestPlugin = plugins[0];
    const { resolveId } = manifestPlugin;
    const { load } = manifestPlugin;
    if (typeof resolveId !== "function" || typeof load !== "function") {
      throw new TypeError("Expected virtual module hooks");
    }
    const id = await resolveId.call(
      {} as never,
      "virtual:ngxdocs/docs-manifest",
      undefined,
      {}
    );
    const moduleCode = await load.call({} as never, id as string, {});
    expect(moduleCode).toContain('"route":"/docs/intro"');
    expect(moduleCode).toContain('"packages":["ngxdocs-core"]');

    const llms = plugins.find(({ name }) => name === "ngxdocs:llms-txt");
    if (typeof llms?.closeBundle !== "function") {
      throw new Error("Missing llms hook");
    }
    await llms.closeBundle.call({ info() {} } as never);
    expect(await readFile(join(root, "dist", "llms.txt"), "utf8")).toContain(
      "[Intro](https://example.com/docs/intro)"
    );

    const robots = plugins.find(({ name }) => name === "ngxdocs:robots-txt");
    if (typeof robots?.closeBundle !== "function") {
      throw new Error("Missing robots hook");
    }
    await robots.closeBundle.call({ info() {} } as never);
    expect(await readFile(join(root, "dist", "robots.txt"), "utf8")).toContain(
      "Sitemap: https://example.com/sitemap.xml"
    );
  });

  it("maps the root document correctly and emits complete sitemap alternates", async () => {
    const root = await mkdtemp(join(tmpdir(), "ngxdocs-vite-seo-"));
    const contentDir = join(root, "content");
    const distDir = join(root, "dist");
    await mkdir(contentDir);
    await writeFile(
      join(contentDir, "quick-start.md"),
      "---\ntitle: Quick Start\n---\n\nStart here"
    );
    await writeFile(join(root, "package.json"), "{}");
    const plugins = ngxdocsVitePlugin({
      brokenLinks: false,
      contentDir,
      distDir,
      llmsTxt: { docsRootSlug: "quick-start" },
      manifest: false,
      packageJsonPath: join(root, "package.json"),
      siteName: "Example",
      siteUrl: "https://example.com",
      sitemap: { docsRootSlug: "quick-start" },
    });
    for (const plugin of plugins) {
      if (typeof plugin.closeBundle === "function") {
        await plugin.closeBundle.call({ info() {} } as never);
      }
    }
    const sitemap = await readFile(join(distDir, "sitemap.xml"), "utf8");
    expect(sitemap).toContain("<loc>https://example.com/</loc>");
    expect(sitemap).toContain("<loc>https://example.com/docs</loc>");
    expect(sitemap).not.toContain("/docs/quick-start");
    expect(sitemap).toContain('hreflang="x-default"');
    expect(sitemap).toContain("<lastmod>");
    expect(await readFile(join(distDir, "llms.txt"), "utf8")).toContain(
      "[Quick Start](https://example.com/docs)"
    );
  });

  it("emits hosting headers, redirects, and the agent readability manifest", async () => {
    const root = await mkdtemp(join(tmpdir(), "ngxdocs-vite-build-"));
    const contentDir = join(root, "content");
    const distDir = join(root, "dist");
    await mkdir(contentDir);
    await writeFile(
      join(contentDir, "intro.md"),
      "---\ntitle: Intro\ndescription: Start here.\n---\n\n# Intro"
    );
    await writeFile(join(root, "package.json"), "{}");
    const plugins = ngxdocsVitePlugin({
      agentManifest: {},
      brokenLinks: false,
      contentDir,
      distDir,
      headers: {},
      llmsTxt: false,
      packageJsonPath: join(root, "package.json"),
      redirects: { entries: [{ from: "/old/*", to: "/docs/:splat" }] },
      rss: { siteDescription: "Latest Example documentation." },
      siteName: "Example",
      siteUrl: "https://example.com",
      sitemap: false,
    });
    for (const plugin of plugins) {
      if (typeof plugin.closeBundle === "function") {
        await plugin.closeBundle.call({ info() {} } as never);
      }
    }
    expect(await readFile(join(distDir, "_headers"), "utf8")).toContain(
      "X-Content-Type-Options: nosniff"
    );
    expect(await readFile(join(distDir, "_redirects"), "utf8")).toContain(
      "/old/*  /docs/:splat  301"
    );
    expect(
      JSON.parse(
        await readFile(join(distDir, "agent-readability.json"), "utf8")
      )
    ).toMatchObject({
      docs: [expect.objectContaining({ title: "Intro" })],
      name: "Example",
    });
    expect(await readFile(join(distDir, "rss.xml"), "utf8")).toContain(
      '<atom:link href="https://example.com/rss.xml"'
    );
  });
});
