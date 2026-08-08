export type SidebarDoc = {
  kind: "doc";
  id: string;
  label: string;
  description?: string;
  icon?: string;
  badge?: string;
  external?: boolean;
};

export type SidebarCategory = {
  kind: "category";
  label: string;
  items: SidebarNode[];
  icon?: string;
  collapsible?: boolean;
  defaultOpen?: boolean;
};

export type SidebarBreak = {
  kind: "break";
};

export type SidebarSeparator = {
  kind: "separator";
  label?: string;
};

export type SidebarNode = SidebarDoc | SidebarCategory | SidebarBreak | SidebarSeparator;

export type FlatSidebarEntry = {
  id: string;
  label: string;
  href: string;
  parents: string[];
};

/**
 * Flatten the sidebar tree into a linear list of doc entries, in their
 * declared order. Used by DocFooter to compute prev/next links.
 */
export function flattenSidebar(
  nodes: readonly SidebarNode[] | undefined,
  locale: string | null,
): FlatSidebarEntry[] {
  const out: FlatSidebarEntry[] = [];
  walk(nodes ?? [], locale, [], out);
  return out;
}

function walk(
  nodes: readonly SidebarNode[],
  locale: string | null,
  parents: string[],
  out: FlatSidebarEntry[],
): void {
  for (const node of nodes) {
    if (node.kind === "doc") {
      const href = locale ? `/${locale}/docs/${node.id}` : `/docs/${node.id}`;
      out.push({ id: node.id, label: node.label, href, parents });
    } else if (node.kind === "category") {
      walk(node.items, locale, [...parents, node.label], out);
    }
  }
}

export function findSidebarIndex(flat: readonly FlatSidebarEntry[], slug: string): number {
  return flat.findIndex((e) => e.id === slug);
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function getBreadcrumbs(
  nodes: readonly SidebarNode[] | undefined,
  slug: string,
  locale: string | null = null,
): BreadcrumbItem[] {
  const entry = flattenSidebar(nodes, locale).find((item) => item.id === slug);
  if (!entry) return [];
  return [...entry.parents.map((label) => ({ label })), { label: entry.label, href: entry.href }];
}
