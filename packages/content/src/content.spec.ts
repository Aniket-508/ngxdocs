import { docsStore, toNgxdocsSource } from "../runtime/src/index";
import {
  createTransformerPipeline,
  defineDocs,
  docsCollection,
  docsMdxCollection,
  generateCollectionTypes,
  validateFrontmatter,
} from "./index";

describe("defineDocs", () => {
  it("defines a collection and validates standard frontmatter", () => {
    const docs = defineDocs({ basePath: "/docs", dir: "src/content" });
    expect(docs.config.dir).toBe("src/content");
    expect(docs.parseFrontmatter({ order: 1, title: "Hello" })).toEqual({
      order: 1,
      title: "Hello",
    });
  });

  it("rejects invalid standard fields", () => {
    expect(() => validateFrontmatter({ title: 42 })).toThrow(/title/);
  });

  it("runs ordered async collection transformers and supports filtering", async () => {
    const transform = createTransformerPipeline<number>([
      { name: "double", transform: (value) => value * 2 },
      { name: "filter", transform: (value) => (value > 3 ? value : undefined) },
    ]);
    await expect(transform([1, 2, 3])).resolves.toEqual([4, 6]);
  });

  it("generates deterministic collection declarations", () => {
    const types = generateCollectionTypes({
      blog: { dir: "content/blog" },
      docs: {
        dir: "content/docs",
        frontmatterType: "DocsFrontmatter & { category: string }",
      },
    });
    expect(types).toContain(
      "export type DocsCollectionFrontmatter = DocsFrontmatter & { category: string }"
    );
    expect(types).toContain('"blog": readonly BlogCollectionFile[]');
  });

  it("constructs Fumadocs-style MDX and grouped collections for Analog", () => {
    const doc = docsMdxCollection({ dir: "content/docs" });
    const group = docsCollection({
      dir: "content/docs",
      docs: { basePath: "/docs" },
      meta: { format: "json" },
    });

    expect(doc.config.dir).toBe("content/docs");
    expect(group.doc.config.basePath).toBe("/docs");
    expect(group.meta).toEqual({ dir: "content/docs", format: "json" });
  });

  it("normalizes eager, lazy, and metadata stores through the runtime entrypoint", () => {
    const pages = {
      list: () => [
        {
          compiled: { frontmatter: { order: 1, title: "Compiled guide" } },
          frontmatter: { title: "Guide" },
          fullPath: "/content/guide.mdx",
          path: "guide.mdx",
        },
      ],
    };
    const meta = {
      list: () => [
        {
          data: { title: "Section" },
          fullPath: "/content/meta.json",
          path: "meta.json",
        },
      ],
    };
    const source = toNgxdocsSource(pages, meta);

    expect(source.files).toEqual([
      {
        absolutePath: "/content/guide.mdx",
        data: {
          compiled: { frontmatter: { order: 1, title: "Compiled guide" } },
          frontmatter: { title: "Guide" },
          fullPath: "/content/guide.mdx",
          order: 1,
          path: "guide.mdx",
          title: "Compiled guide",
        },
        path: "guide.mdx",
        type: "page",
      },
      {
        absolutePath: "/content/meta.json",
        data: { title: "Section" },
        path: "meta.json",
        type: "meta",
      },
    ]);
    expect(docsStore(pages, meta).toNgxdocsSource()).toEqual(source);
    expect(docsStore(pages, meta).toFumadocsSource()).toEqual(source);
  });
});
