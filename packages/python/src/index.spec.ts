import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
  convert,
  frontmatter,
  pythonModuleToFiles,
  pythonModuleToMarkdown,
  pythonReferenceToStructuredData,
  write,
} from "./index";
import type { ModuleInterface, PythonModule } from "./index";

const moduleFixture: PythonModule = {
  docstring: "Documentation helpers.",
  kind: "module",
  members: [
    {
      docstring: "API client.",
      kind: "class",
      members: [
        {
          kind: "method",
          name: "fetch",
          qualifiedName: "acme.docs.Client.fetch",
          returns: "dict",
          signature: "fetch(path: str) -> dict",
        },
      ],
      name: "Client",
      parameters: [{ annotation: "str", name: "token" }],
      qualifiedName: "acme.docs.Client",
      signature: "Client(token: str)",
    },
  ],
  name: "acme.docs",
  qualifiedName: "acme.docs",
  version: "1.0.0",
};

describe("Ngxdocs Python", () => {
  const directories: string[] = [];
  afterEach(async () => {
    await Promise.all(
      directories
        .splice(0)
        .map((path) => rm(path, { force: true, recursive: true }))
    );
  });
  it("converts a typed introspection tree to Markdown", () => {
    const markdown = pythonModuleToMarkdown(moduleFixture);
    expect(markdown).toContain("# acme.docs");
    expect(markdown).toContain("Client(token: str)");
    expect(markdown).toContain("| `token` | str | — |");
  });

  it("supports split class output and structured search data", () => {
    expect(
      pythonModuleToFiles(moduleFixture, { splitClasses: true })
    ).toHaveLength(2);
    expect(pythonReferenceToStructuredData(moduleFixture)).toContain(
      "acme.docs.Client.fetch"
    );
  });

  it("matches Fumadocs Python conversion and YAML writer contracts", async () => {
    const module: ModuleInterface = {
      attributes: [],
      classes: {},
      description: "Python docs.",
      docstring: null,
      functions: {
        greet: {
          description: "Say hello.",
          docstring: [],
          name: "greet",
          parameters: [
            { annotation: "str", description: "Recipient.", name: "name" },
          ],
          path: "acme.greet",
          returns: { annotation: "str", description: "Greeting.", name: "" },
          signature: "greet(name: str)",
          source: "def greet(name): return f'Hello {name}'",
        },
      },
      modules: {},
      name: "acme",
      path: "acme",
    };
    const output = convert(module, { baseUrl: "/reference" });
    expect(output[0].path).toBe("acme/index.mdx");
    expect(output[0].content).toContain("<PyFunction");
    expect(frontmatter({ title: "Python" })).toContain("title: Python");

    const outDir = await mkdtemp(join(tmpdir(), "ngxdocs-python-"));
    directories.push(outDir);
    await write(output, { outDir });
    expect(await readFile(join(outDir, "index.mdx"), "utf8")).toContain(
      "title: acme"
    );
  });
});
