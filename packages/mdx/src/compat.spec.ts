import "@angular/compiler";
import { runMdxCli } from "ngxdocs-mdx/bin";
import { createMdxPlugin } from "ngxdocs-mdx/bun";
import { buildConfig, defineConfig, defineDocs } from "ngxdocs-mdx/config";
import {
  defineCollections as defineMacroCollections,
  macroId,
  parseMacroId,
} from "ngxdocs-mdx/macro";
import { createMDX } from "ngxdocs-mdx/next";
import { getRegisteredOptions, register } from "ngxdocs-mdx/node";
import indexFile from "ngxdocs-mdx/plugins/index-file";
import jsonSchema from "ngxdocs-mdx/plugins/json-schema";
import lastModified from "ngxdocs-mdx/plugins/last-modified";
import rolldown from "ngxdocs-mdx/rolldown";
import { createClientLoader } from "ngxdocs-mdx/runtime/browser";
import { dynamic } from "ngxdocs-mdx/runtime/dynamic";
import { docs } from "ngxdocs-mdx/runtime/macro";
import { server } from "ngxdocs-mdx/runtime/server";
import { fumadocsMdx } from "ngxdocs-mdx/vite";
import metaLoader from "ngxdocs-mdx/webpack/meta";

describe("fumadocs-mdx compatibility entrypoints", () => {
  it("defines and builds typed collection configuration", () => {
    const docsCollection = defineDocs({ dir: "content" });
    const config = defineConfig({ collections: { docs: docsCollection } });
    expect(buildConfig(config, "/repo")).toMatchObject({
      collections: { docs: { dir: "content", type: "docs" } },
      cwd: "/repo",
    });
    expect(defineMacroCollections({ docs: { dir: "content" } })).toEqual({
      docs: { dir: "content" },
    });
  });

  it("loads browser, server, dynamic, and macro runtime collections", async () => {
    const client = createClientLoader({
      "./guide.mdx": async () => ({ title: "Guide" }),
    });
    expect(client.paths()).toEqual(["guide.mdx"]);
    await expect(client.load("guide.mdx")).resolves.toEqual({ title: "Guide" });

    const runtime = server<{ docs: unknown }>();
    await expect(
      runtime.doc("docs", "/content", {
        "./guide.mdx": { default: "body", title: "Guide" },
      })
    ).resolves.toMatchObject([
      { body: "body", info: { path: "guide.mdx" }, title: "Guide" },
    ]);
    await expect(dynamic({ docs: {} })).resolves.toMatchObject({
      config: { docs: {} },
    });
    await expect(
      docs({ docs: { "guide.mdx": { default: "body" } } })
    ).resolves.toMatchObject({
      docs: [{ body: "body" }],
    });
  });

  it("publishes build integrations and deterministic transforms", async () => {
    expect(fumadocsMdx()[0].name).toBe("ngxdocs-mdx");
    expect(rolldown()[0].name).toBe("ngxdocs-mdx");
    expect(createMdxPlugin().name).toBe("ngxdocs-mdx");
    expect(createMDX()({ name: "analog" }).ngxdocsMdx[0].name).toBe(
      "ngxdocs-mdx"
    );
    expect(runMdxCli(["--content=articles"])).toContain(
      'contentDir = "articles"'
    );

    const index = indexFile({ index: "readme" });
    expect(index.index).toBe("readme");
    await expect(
      Promise.resolve(
        jsonSchema({ insert: true, schema: { type: "object" } }).transform(
          "body"
        )
      )
    ).resolves.toContain("json-schema");
    await expect(
      Promise.resolve(lastModified({ date: 42 }).transform("body"))
    ).resolves.toContain("42");
    expect(metaLoader("---\ntitle: Demo\n---\nBody")).toContain("title: Demo");
  });

  it("supports macro IDs and loader registration", () => {
    const id = macroId("./source.config.ts", "docs");
    expect(parseMacroId(id)).toEqual({
      config: "./source.config.ts",
      name: "docs",
    });
    const unregister = register({ outDir: ".generated" });
    expect(getRegisteredOptions()).toEqual({ outDir: ".generated" });
    unregister();
    expect(getRegisteredOptions()).toBeUndefined();
  });
});
