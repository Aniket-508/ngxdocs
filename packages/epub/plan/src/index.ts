export interface EpubPlanPage {
  title: string;
  slug: string;
}

export interface EpubPlan {
  title: string;
  language: string;
  chapters: Array<EpubPlanPage & { file: string }>;
  files: string[];
}

export function createEpubPlan(
  title: string,
  pages: ReadonlyArray<EpubPlanPage>,
  language = "en",
): EpubPlan {
  const chapters = pages.map((page, index) => ({
    ...page,
    file: `OEBPS/chapter-${index + 1}.xhtml`,
  }));
  return {
    title,
    language,
    chapters,
    files: [
      "mimetype",
      "META-INF/container.xml",
      "OEBPS/content.opf",
      "OEBPS/nav.xhtml",
      "OEBPS/styles.css",
      ...chapters.map((chapter) => chapter.file),
    ],
  };
}
