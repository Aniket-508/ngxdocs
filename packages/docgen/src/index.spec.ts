import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { Root } from "mdast";
import { afterEach, describe, expect, it } from "vitest";

import {
  createMdxExpressionValue,
  fileGenerator,
  readMdxAttributeValue,
  remarkDocGen,
  remarkInstall,
  remarkShow,
  remarkTypeScriptToJavaScript,
  stripTypeScript,
} from "./index";

describe("docgen remark utilities", () => {
  const dirs: string[] = [];
  afterEach(async () => {
    await Promise.all(
      dirs.splice(0).map((dir) => rm(dir, { force: true, recursive: true }))
    );
  });

  it("replaces doc-gen JSON blocks with file content", async () => {
    const dir = await mkdtemp(join(tmpdir(), "ngxdocs-docgen-"));
    dirs.push(dir);
    await writeFile(join(dir, "sample.ts"), "export const answer = 42;\n");
    const tree: Root = {
      children: [
        {
          lang: "json",
          meta: "doc-gen:file",
          type: "code",
          value: JSON.stringify({ codeblock: true, file: "sample.ts" }),
        },
      ],
      type: "root",
    };
    await remarkDocGen({ generators: [fileGenerator()] })(tree, {
      cwd: dir,
      path: join(dir, "page.md"),
    } as never);
    expect(tree.children[0]).toMatchObject({
      lang: "ts",
      type: "code",
      value: "export const answer = 42;",
    });
  });

  it("leaves blocks for unknown generators untouched like Fumadocs", async () => {
    const tree: Root = {
      children: [
        { lang: "json", meta: "doc-gen:missing", type: "code", value: "{}" },
      ],
      type: "root",
    };
    await remarkDocGen({})(tree, {
      cwd: "/tmp",
      path: "/tmp/page.md",
    } as never);
    expect(tree.children[0]).toMatchObject({
      meta: "doc-gen:missing",
      type: "code",
    });
  });

  it("generates package-manager tabs", () => {
    const tree: Root = {
      children: [
        { lang: "package-install", type: "code", value: "ngxdocs-ui" },
      ],
      type: "root",
    };
    remarkInstall()(tree, {} as never);
    const tabs = tree.children[0] as unknown as {
      children: { children: { value: string }[] }[];
    };
    expect(tabs.children.map((tab) => tab.children[0].value)).toEqual([
      "npm install ngxdocs-ui",
      "pnpm add ngxdocs-ui",
      "yarn add ngxdocs-ui",
      "bun add ngxdocs-ui",
    ]);
  });

  it("transpiles triggered TypeScript blocks into tabbed JavaScript", () => {
    const tree: Root = {
      children: [
        {
          lang: "ts",
          meta: "title=sample ts2js",
          type: "code",
          value: "const n: number = 1;",
        },
      ],
      type: "root",
    };
    remarkTypeScriptToJavaScript()(tree, {} as never);
    const tabs = tree.children[0] as unknown as {
      children: { children: { value: string }[] }[];
    };
    expect(tabs.children[1].children[0].value).toBe("const n = 1;");
  });

  it("exposes the dedicated remark-ts2js entrypoint contract", async () => {
    const secondary = await import("../remark-ts2js/src/index");
    expect(secondary.remarkTypeScriptToJavaScript).toBe(
      remarkTypeScriptToJavaScript
    );
  });

  it("conditionally retains MDX children", async () => {
    const tree = {
      children: [
        {
          attributes: [{ name: "on", value: { value: "enabled" } }],
          children: [
            {
              children: [{ type: "text", value: "Visible" }],
              type: "paragraph",
            },
          ],
          name: "show",
          type: "mdxJsxFlowElement",
        },
      ],
      type: "root",
    } as unknown as Root;
    await remarkShow({ variables: { enabled: true } })(tree, {} as never);
    expect(
      (tree.children[0] as unknown as { name: string | null }).name
    ).toBeNull();
    expect(
      (tree.children[0] as unknown as { children: unknown[] }).children
    ).toHaveLength(1);
  });

  it("creates and reads ESTree-compatible MDX attributes", () => {
    const expression = createMdxExpressionValue(["npm", "pnpm"]);
    expect(expression).toMatchObject({
      data: { estree: { body: [{ expression: { type: "ArrayExpression" } }] } },
      type: "mdxJsxAttributeValueExpression",
    });
    expect(
      readMdxAttributeValue({ value: { value: "count + 1" } }, { count: 2 })
    ).toBe(3);
  });

  it("strips complex TSX types with the TypeScript compiler", () => {
    expect(
      stripTypeScript(
        "const view = <T,>(value: T) => <span>{String(value)}</span>;",
        {
          jsx: true,
        }
      )
    ).toContain("const view = (value) => <span>{String(value)}</span>;");
  });
});
