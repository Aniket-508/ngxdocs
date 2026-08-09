import { createDocsSource, createSource } from "./source";
import type { DocsContentFile, DocsFrontmatter } from "./source";

function file(
  slug: string,
  attributes: DocsFrontmatter
): DocsContentFile<DocsFrontmatter> {
  return {
    attributes,
    content: `Body for ${attributes.title}`,
    filename: `${slug}.md`,
    slug,
  };
}

describe("createDocsSource", () => {
  it("normalizes nested index and locale paths", () => {
    const [page] = createDocsSource(
      [file("/src/content/de/guides/index.md", { title: "Guides" })],
      { basePath: "/handbook", localeCodes: ["de"] }
    );

    expect(page.slug).toBe("guides");
    expect(page.href).toBe("/handbook/guides");
  });

  it("filters drafts and sorts visible pages", () => {
    const pages = createDocsSource([
      file("second", { order: 2, title: "Second" }),
      file("draft", { draft: true, order: 0, title: "Draft" }),
      file("first", { order: 1, title: "First" }),
    ]);

    expect(pages.map((page) => page.title)).toEqual(["First", "Second"]);
  });

  it("exposes page-tree and static-param APIs through a headless source", () => {
    const source = createSource([
      file("guides/start", {
        section: "Guides",
        sectionOrder: 2,
        title: "Start",
      }),
    ]);

    expect(source.getPage(["guides", "start"])?.title).toBe("Start");
    expect(source.getPageTree()[0]).toMatchObject({
      kind: "category",
      label: "Guides",
    });
    expect(source.generateParams()).toEqual([{ slug: ["guides", "start"] }]);
  });
});
