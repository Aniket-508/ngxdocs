import {
  BASE_UI_I18N,
  BASE_UI_SEARCH,
  BASE_UI_TREE,
  NgxdocsSlot,
  createCopyButtonState,
  createFooterItems,
  createScrollTopState,
  createSearchController,
  defaultBaseUiTranslations,
  injectBaseUiI18n,
  injectBaseUiSearch,
  injectBaseUiTree,
  provideBaseUi,
} from "@ngxdocs/base-ui";
import type { BaseUiTranslations } from "@ngxdocs/base-ui";
import type { DocsPage, SidebarNode } from "ngxdocs-core";

import {
  Button,
  Collapsible,
  DynamicCodeBlock,
  GitHubInfo,
  Heading,
  ImageZoom,
  InlineToc,
  NavigationMenu,
  Popover,
  ScrollArea,
} from "./components/advanced";
import {
  Accordion,
  Banner,
  Callout,
  Card,
  CodeBlock,
  FileEntry,
  Files,
  Step,
  Steps,
  Tab,
  Tabs,
  TypeTable,
} from "./components/primitives";

export {
  BASE_UI_I18N,
  BASE_UI_SEARCH,
  BASE_UI_TREE,
  createCopyButtonState,
  createFooterItems,
  createSearchController,
  createScrollTopState,
  defaultBaseUiTranslations,
  injectBaseUiI18n,
  injectBaseUiSearch,
  injectBaseUiTree,
  NgxdocsSlot,
  provideBaseUi,
  type BaseUiTranslations,
};

export const UI_MDX_COMPONENTS = {
  Accordion,
  Banner,
  Button,
  Callout,
  Card,
  CodeBlock,
  Collapsible,
  DynamicCodeBlock,
  File: FileEntry,
  Files,
  GitHubInfo,
  Heading,
  ImageZoom,
  InlineToc,
  NavigationMenu,
  Popover,
  ScrollArea,
  Step,
  Steps,
  Tab,
  Tabs,
  TypeTable,
} as const;

export interface SidebarTab {
  id: string;
  label: string;
  href?: string;
  items: readonly SidebarNode[];
}

/** Convert top-level page-tree groups into the tab model used by Flux and Notebook sidebars. */
export function getSidebarTabs(nodes: readonly SidebarNode[]): SidebarTab[] {
  return nodes.flatMap((node, index): SidebarTab[] => {
    if (node.kind === "category") {
      const first = firstDoc(node.items);
      return [
        {
          href: first ? `/docs/${first.id}` : undefined,
          id: slugify(node.label) || `tab-${index}`,
          items: node.items,
          label: node.label,
        },
      ];
    }
    if (node.kind === "doc") {
      return [
        {
          href: `/docs/${node.id}`,
          id: node.id,
          items: [node],
          label: node.label,
        },
      ];
    }
    return [];
  });
}

export function createPageFooterItems(
  pages: readonly DocsPage[],
  slug: string
) {
  return createFooterItems(pages, slug);
}

function firstDoc(
  nodes: readonly SidebarNode[]
): Extract<SidebarNode, { kind: "doc" }> | undefined {
  for (const node of nodes) {
    if (node.kind === "doc") {
      return node;
    }
    if (node.kind === "category") {
      const nested = firstDoc(node.items);
      if (nested) {
        return nested;
      }
    }
  }
  return undefined;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-|-$/g, "");
}
