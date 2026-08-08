import type { SidebarNode } from "ngxdocs-core/page-tree";

/**
 * The navigation tree is deliberately separate from the on-disk content
 * layout. That mirrors Fumadocs' page-tree model and lets authors curate
 * labels, nesting, breaks, and ordering without renaming source files.
 */
export function getSidebar(): SidebarNode[] {
  return [
    {
      kind: "doc",
      id: "introduction",
      label: $localize`:@@sidebar.introduction:Introduction`,
    },
    {
      kind: "doc",
      id: "getting-started",
      label: $localize`:@@sidebar.getting-started:Getting Started`,
    },
    {
      kind: "doc",
      id: "configuration",
      label: $localize`:@@sidebar.configuration:Configuration`,
    },
    {
      kind: "doc",
      id: "packages",
      label: $localize`:@@sidebar.packages:Packages & parity`,
      badge: "New",
    },
    { kind: "break" },
    {
      kind: "category",
      label: $localize`:@@sidebar.core-concepts:Core Concepts`,
      items: [
        {
          kind: "doc",
          id: "core-concepts/source-api",
          label: $localize`:@@sidebar.source-api:Source API`,
        },
        {
          kind: "doc",
          id: "core-concepts/page-tree",
          label: $localize`:@@sidebar.page-tree:Page tree`,
        },
      ],
    },
    {
      kind: "category",
      label: $localize`:@@sidebar.components:Components`,
      items: [
        {
          kind: "doc",
          id: "components/overview",
          label: $localize`:@@sidebar.components-overview:Overview`,
        },
        {
          kind: "doc",
          id: "components/markdown",
          label: $localize`:@@sidebar.markdown-components:Markdown components`,
        },
        {
          kind: "doc",
          id: "components/showcase",
          label: $localize`:@@sidebar.component-showcase:Live showcase`,
        },
      ],
    },
    {
      kind: "category",
      label: $localize`:@@sidebar.guides:Guides`,
      items: [
        {
          kind: "doc",
          id: "guides/search",
          label: $localize`:@@sidebar.search:Search`,
        },
        {
          kind: "doc",
          id: "guides/theming",
          label: $localize`:@@sidebar.theming:Theming`,
        },
      ],
    },
    {
      kind: "category",
      label: $localize`:@@sidebar.integrations:Integrations`,
      items: [
        {
          kind: "doc",
          id: "api-reference",
          label: $localize`:@@sidebar.openapi:OpenAPI reference`,
          badge: "API",
        },
        {
          kind: "doc",
          id: "api-schema",
          label: $localize`:@@sidebar.schema:JSON Schema reference`,
          badge: "API",
        },
        {
          kind: "doc",
          id: "language-packs",
          label: $localize`:@@sidebar.languages:Language packs`,
          badge: "i18n",
        },
        {
          kind: "doc",
          id: "asyncapi",
          label: $localize`:@@sidebar.asyncapi:AsyncAPI reference`,
          badge: "Events",
        },
        {
          kind: "doc",
          id: "graphql",
          label: $localize`:@@sidebar.graphql:GraphQL reference`,
          badge: "GraphQL",
        },
        {
          kind: "doc",
          id: "framework-toolkit",
          label: $localize`:@@sidebar.framework-toolkit:Framework toolkit`,
          badge: "New",
        },
        {
          kind: "doc",
          id: "authoring-toolkit",
          label: $localize`:@@sidebar.authoring-toolkit:Authoring toolkit`,
          badge: "New",
        },
        {
          kind: "doc",
          id: "content-adapters",
          label: $localize`:@@sidebar.content-adapters:Content adapters`,
          badge: "New",
        },
        {
          kind: "doc",
          id: "project-tooling",
          label: $localize`:@@sidebar.project-tooling:Project tooling`,
          badge: "New",
        },
      ],
    },
  ];
}
