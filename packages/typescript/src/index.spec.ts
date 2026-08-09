import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import {
  FileSystemDocCache,
  MemoryDocCache,
  createFileSystemGeneratorCache,
  createGenerator,
  createProject,
  generateHash,
  remarkAutoTypeTable,
} from "./index";

const source = `
/** Button configuration. */
export interface ButtonOptions {
  /** Visible label. */
  readonly label: string;
  /** Color scheme. @defaultValue \`primary\` */
  tone?: "primary" | "danger";
  /** Old flag. @deprecated Use tone. */
  legacy: boolean;
  /** @internal */
  debug?: boolean;
}

export type Size = "sm" | "lg";
`;

describe("TypeScript documentation generator", () => {
  it("extracts exported symbols, properties, types, and comments", async () => {
    const docs = await createGenerator().generateDocumentation(
      { content: source, path: "button.ts" },
      "ButtonOptions"
    );
    expect(docs).toHaveLength(1);
    expect(docs[0]).toMatchObject({
      description: "Button configuration.",
      kind: "interface",
      name: "ButtonOptions",
    });
    expect(docs[0].entries.map((entry) => entry.name)).toEqual([
      "label",
      "tone",
      "legacy",
    ]);
    expect(docs[0].entries[1]).toMatchObject({
      required: false,
      simplifiedType: "union",
    });
    expect(docs[0].entries[2].deprecated).toBe(true);
  });

  it("generates every export when no name is supplied", async () => {
    const docs = await createGenerator().generateDocumentation({
      content: source,
      path: "button.ts",
    });
    expect(docs.map((doc) => doc.name)).toEqual(["ButtonOptions", "Size"]);
  });

  it("generates inline type tables", async () => {
    const docs = await createGenerator().generateTypeTable({
      type: "{ enabled: boolean; count?: number }",
    });
    expect(docs[0].name).toBe("$Fumadocs");
    expect(docs[0].entries.map((entry) => entry.name)).toEqual([
      "enabled",
      "count",
    ]);
  });

  it("uses a pluggable cache", async () => {
    const cache = new MemoryDocCache();
    const read = vi.spyOn(cache, "read");
    const generator = createGenerator({ cache });
    await generator.generateDocumentation({
      content: source,
      path: "button.ts",
    });
    await generator.generateDocumentation({
      content: source,
      path: "button.ts",
    });
    expect(read).toHaveBeenCalledTimes(2);
    expect(read.mock.results[1].value).toBeDefined();
  });

  it("deeply simplifies nested object and union types", async () => {
    const docs = await createGenerator().generateTypeTable({
      type: "{ nested: { mode: 'a' | 'b'; values: number[] } }",
    });
    expect(docs[0].entries[0].simplified).toMatchObject({
      kind: "object",
      properties: [
        { name: "mode", type: { kind: "union" } },
        { name: "values", type: { kind: "array" } },
      ],
    });
  });

  it("turns AutoTypeTable MDX nodes into generated TypeTable data", async () => {
    const tree = {
      children: [
        {
          attributes: [{ name: "type", value: "{ enabled: boolean }" }],
          children: [],
          name: "AutoTypeTable",
          type: "mdxJsxFlowElement",
        },
      ],
      type: "root",
    };
    await remarkAutoTypeTable()(tree);
    expect(tree.children[0].type).toBe("root");
    expect(tree.children[0].children[0].name).toBe("TypeTable");
    expect(tree.children[0].children[0].attributes[1]).toMatchObject({
      name: "docs",
      value: { type: "mdxJsxAttributeValueExpression" },
    });
  });

  it("creates a ts-morph project and exposes deterministic reference cache helpers", async () => {
    const project = await createProject();
    expect(project.getSourceFiles()).toEqual([]);
    expect(generateHash("ngxdocs")).toBe(generateHash("ngxdocs"));
    expect(generateHash("ngxdocs")).toHaveLength(12);

    const directory = await mkdtemp(
      join(tmpdir(), "ngxdocs-typescript-cache-")
    );
    try {
      const cache = createFileSystemGeneratorCache(directory);
      await cache.write("entry", { framework: "Angular" });
      expect(await cache.read("entry")).toEqual({ framework: "Angular" });
      expect(await cache.read("missing")).toBeUndefined();
    } finally {
      await rm(directory, { force: true, recursive: true });
    }
  });

  it("runs entry transforms with the reference generator context", async () => {
    let contextName: string | undefined;
    const docs = await createGenerator().generateDocumentation(
      { content: source, path: "button.ts" },
      "ButtonOptions",
      {
        transform(entry) {
          contextName = this.declaration.getSymbol()?.getName();
          if (entry.name === "label") {
            entry.typeHref = "/docs/types/string";
          }
        },
      }
    );
    expect(contextName).toBe("ButtonOptions");
    expect(docs[0].entries[0].typeHref).toBe("/docs/types/string");
  });

  it("exports a filesystem cache implementation", () => {
    expect(new FileSystemDocCache(".cache")).toBeInstanceOf(FileSystemDocCache);
  });
});
