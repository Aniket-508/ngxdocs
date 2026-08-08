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
  type ModuleInterface,
  type PythonModule,
} from "./index";

const moduleFixture: PythonModule = {
  name: "acme.docs",
  qualifiedName: "acme.docs",
  kind: "module",
  docstring: "Documentation helpers.",
  version: "1.0.0",
  members: [
    {
      name: "Client",
      qualifiedName: "acme.docs.Client",
      kind: "class",
      signature: "Client(token: str)",
      docstring: "API client.",
      parameters: [{ name: "token", annotation: "str" }],
      members: [
        {
          name: "fetch",
          qualifiedName: "acme.docs.Client.fetch",
          kind: "method",
          signature: "fetch(path: str) -> dict",
          returns: "dict",
        },
      ],
    },
  ],
};

describe("ngxdocs Python", () => {
  const directories: string[] = [];
  afterEach(async () => {
    await Promise.all(
      directories.splice(0).map((path) => rm(path, { recursive: true, force: true })),
    );
  });
  it("converts a typed introspection tree to Markdown", () => {
    const markdown = pythonModuleToMarkdown(moduleFixture);
    expect(markdown).toContain("# acme.docs");
    expect(markdown).toContain("Client(token: str)");
    expect(markdown).toContain("| `token` | str | — |");
  });

  it("supports split class output and structured search data", () => {
    expect(pythonModuleToFiles(moduleFixture, { splitClasses: true })).toHaveLength(2);
    expect(pythonReferenceToStructuredData(moduleFixture)).toContain("acme.docs.Client.fetch");
  });

  it("matches Fumadocs Python conversion and YAML writer contracts", async () => {
    const module: ModuleInterface = {
      name: "acme",
      path: "acme",
      description: "Python docs.",
      docstring: null,
      modules: {},
      attributes: [],
      classes: {},
      functions: {
        greet: {
          name: "greet",
          path: "acme.greet",
          signature: "greet(name: str)",
          description: "Say hello.",
          docstring: [],
          parameters: [{ name: "name", annotation: "str", description: "Recipient." }],
          returns: { name: "", annotation: "str", description: "Greeting." },
          source: "def greet(name): return f'Hello {name}'",
        },
      },
    };
    const output = convert(module, { baseUrl: "/reference" });
    expect(output[0].path).toBe("acme/index.mdx");
    expect(output[0].content).toContain("<PyFunction");
    expect(frontmatter({ title: "Python" })).toContain("title: Python");

    const outDir = await mkdtemp(join(tmpdir(), "ngxdocs-python-"));
    directories.push(outDir);
    await write(output, { outDir });
    expect(await readFile(join(outDir, "index.mdx"), "utf8")).toContain("title: acme");
  });
});
