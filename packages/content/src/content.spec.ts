import {
  createTransformerPipeline,
  defineDocs,
  docsCollection,
  docsMdxCollection,
  generateCollectionTypes,
  validateFrontmatter,
} from "./index";
import { docsStore, toNgxdocsSource } from "../runtime/src/index";

describe("defineDocs", () => {
  it("defines a collection and validates standard frontmatter", () => {
    const docs = defineDocs({ dir: "src/content", basePath: "/docs" });
    expect(docs.config.dir).toBe("src/content");
    expect(docs.parseFrontmatter({ title: "Hello", order: 1 })).toEqual({
      title: "Hello",
      order: 1,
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
      docs: {
        dir: "content/docs",
        frontmatterType: "DocsFrontmatter & { category: string }",
      },
      blog: { dir: "content/blog" },
    });
    expect(types).toContain(
      "export type DocsCollectionFrontmatter = DocsFrontmatter & { category: string }",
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
          path: "guide.mdx",
          fullPath: "/content/guide.mdx",
          frontmatter: { title: "Guide" },
          compiled: { frontmatter: { title: "Compiled guide", order: 1 } },
        },
      ],
    };
    const meta = {
      list: () => [
        {
          path: "meta.json",
          fullPath: "/content/meta.json",
          data: { title: "Section" },
        },
      ],
    };
    const source = toNgxdocsSource(pages, meta);

    expect(source.files).toEqual([
      {
        type: "page",
        data: {
          path: "guide.mdx",
          fullPath: "/content/guide.mdx",
          frontmatter: { title: "Guide" },
          compiled: { frontmatter: { title: "Compiled guide", order: 1 } },
          title: "Compiled guide",
          order: 1,
        },
        path: "guide.mdx",
        absolutePath: "/content/guide.mdx",
      },
      {
        type: "meta",
        data: { title: "Section" },
        path: "meta.json",
        absolutePath: "/content/meta.json",
      },
    ]);
    expect(docsStore(pages, meta).toNgxdocsSource()).toEqual(source);
    expect(docsStore(pages, meta).toFumadocsSource()).toEqual(source);
  });
});
