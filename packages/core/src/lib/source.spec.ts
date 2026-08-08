import {
  createDocsSource,
  createSource,
  type DocsContentFile,
  type DocsFrontmatter,
} from "./source";

function file(slug: string, attributes: DocsFrontmatter): DocsContentFile<DocsFrontmatter> {
  return {
    filename: `${slug}.md`,
    slug,
    content: `Body for ${attributes.title}`,
    attributes,
  };
}

describe("createDocsSource", () => {
  it("normalizes nested index and locale paths", () => {
    const [page] = createDocsSource(
      [file("/src/content/de/guides/index.md", { title: "Guides" })],
      { basePath: "/handbook", localeCodes: ["de"] },
    );

    expect(page.slug).toBe("guides");
    expect(page.href).toBe("/handbook/guides");
  });

  it("filters drafts and sorts visible pages", () => {
    const pages = createDocsSource([
      file("second", { title: "Second", order: 2 }),
      file("draft", { title: "Draft", draft: true, order: 0 }),
      file("first", { title: "First", order: 1 }),
    ]);

    expect(pages.map((page) => page.title)).toEqual(["First", "Second"]);
  });

  it("exposes page-tree and static-param APIs through a headless source", () => {
    const source = createSource([
      file("guides/start", { title: "Start", section: "Guides", sectionOrder: 2 }),
    ]);

    expect(source.getPage(["guides", "start"])?.title).toBe("Start");
    expect(source.getPageTree()[0]).toMatchObject({ kind: "category", label: "Guides" });
    expect(source.generateParams()).toEqual([{ slug: ["guides", "start"] }]);
  });
});
