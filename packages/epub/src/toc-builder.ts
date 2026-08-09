import type { DocsPage, SidebarNode } from "ngxdocs-core";

/** Resolve pages in the same depth-first order used by the sidebar. */
export function getPagesInTreeOrder(
  nodes: readonly SidebarNode[],
  getPage: (id: string) => DocsPage | undefined
): DocsPage[] {
  const pages: DocsPage[] = [];
  for (const node of nodes) {
    if (node.kind === "doc") {
      const page = getPage(node.id);
      if (page) {
        pages.push(page);
      }
    } else if (node.kind === "category") {
      pages.push(...getPagesInTreeOrder(node.items, getPage));
    }
  }
  return pages;
}
