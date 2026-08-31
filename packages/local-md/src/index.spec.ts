import "@angular/compiler";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { rendererFromSerialized } from "@ngxdocs/local-md/client";
import { DevClient } from "@ngxdocs/local-md/dev/angular-client";
import { localContentPlugin, watchWithVite } from "@ngxdocs/local-md/dev/vite";
import { watchWithDevServer } from "@ngxdocs/local-md/dev/ws";
import { executorNative } from "@ngxdocs/local-md/js/executor-native";
import { executorVirtual } from "@ngxdocs/local-md/js/executor-virtual";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { compileExecutableMdx, compileMarkdown, localMd } from "./index";

describe("localMd", () => {
  let dir = "";

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "ngxdocs-local-md-"));
    await writeFile(
      join(dir, "guide.md"),
      `---\ntitle: Local guide\ndescription: Cached Markdown\norder: 2\n---\n## Install\n\nHello.\n\n### Install\n`
    );
    await writeFile(join(dir, "meta.json"), '{"title":"Local docs"}');
  });

  afterEach(async () => {
    await rm(dir, { force: true, recursive: true });
  });

  it("compiles frontmatter, HTML, and stable duplicate heading IDs", () => {
    const result = compileMarkdown(
      "---\ntitle: Hello\n---\n## Start\n## Start"
    );
    expect(result.frontmatter.title).toBe("Hello");
    expect(result.html).toContain("<h2>Start</h2>");
    expect(result.toc.map((item) => item.id)).toEqual(["start", "start-1"]);
  });

  it("loads Markdown and JSON metadata through local-content", async () => {
    const result = await localMd({ dir }).staticSource();
    expect(
      result.files.map((file) => `${file.type}:${file.path}`).sort()
    ).toEqual(["meta:meta.json", "page:guide.md"]);
  });

  it("adapts local Markdown into an Ngxdocs source", async () => {
    const source = await localMd({
      basePath: "/handbook",
      dir,
    }).staticDocsSource();
    expect(source.pages).toHaveLength(1);
    expect(source.pages[0]).toMatchObject({
      href: "/handbook/guide",
      order: 2,
      title: "Local guide",
    });
    expect(source.pages[0].toc).toHaveLength(2);
  });

  it("supports custom schema validation", () => {
    expect(() =>
      compileMarkdown("---\ntitle: 42\n---\nBody", {
        validateFrontmatter(value) {
          const candidate = value as { title?: unknown };
          if (typeof candidate.title !== "string") {
            throw new Error("invalid title");
          }
          return { title: candidate.title };
        },
      })
    ).toThrow("invalid title");
  });

  it("binds executable ESM scope and Angular component inputs", async () => {
    const result = await compileExecutableMdx(
      "---\ntitle: Demo\n---\nexport const count = 2;\n\n<Demo value={count + 1} />",
      { runtime: { components: { Demo: class Demo {} } } }
    );
    expect(result.runtime.exports["count"]).toBe(2);
    expect(result.runtime.segments).toContainEqual({
      children: undefined,
      inputs: { value: 3 },
      kind: "component",
      name: "Demo",
    });
  });

  it("restores the client renderer from a serialized runtime document", async () => {
    const compiled = await compileExecutableMdx(
      'export const framework = "Angular";\n\n## {{ framework }} runtime'
    );
    const renderer = rendererFromSerialized<{ framework: string }>(
      compiled.runtime
    );

    expect(renderer.serialize()).toBe(compiled.runtime);
    expect(renderer.renderSync().exports.framework).toBe("Angular");
    await expect(renderer.render()).resolves.toMatchObject({
      body: compiled.runtime,
    });
  });

  it("executes trusted JavaScript and CSP-safe structured expressions", () => {
    const native = executorNative({ filePath: "native.mdx", jsx: {} });
    expect(native.expression("count + 1", { count: 2 })).toBe(3);
    native.program(
      "export const answer = count * 2; export default answer + 1;",
      {
        count: 2,
      }
    );
    expect(native.getExports()).toEqual({ answer: 4, default: 5 });

    const virtual = executorVirtual({ filePath: "virtual.mdx", jsx: {} });
    expect(
      virtual.expression(
        {
          left: { name: "count", type: "Identifier" },
          operator: "+",
          right: { type: "Literal", value: 1 },
          type: "BinaryExpression",
        },
        { count: 2 }
      )
    ).toBe(3);
    virtual.program(
      {
        body: [
          {
            declaration: {
              declarations: [
                {
                  id: { name: "answer", type: "Identifier" },
                  init: { type: "Literal", value: 42 },
                  type: "VariableDeclarator",
                },
              ],
              type: "VariableDeclaration",
            },
            type: "ExportNamedDeclaration",
          },
        ],
        type: "Program",
      },
      {}
    );
    expect(virtual.getExports()).toEqual({ answer: 42 });
  });

  it("publishes the development adapters through local-md entrypoints", () => {
    expect(DevClient).toBeTypeOf("function");
    expect(localContentPlugin().name).toBe("ngxdocs-local-content");
    expect(watchWithVite).toBeTypeOf("function");
    expect(watchWithDevServer).toBeTypeOf("function");
  });
});
