import { describe, expect, it } from "vitest";

import { findSidebarIndex, flattenSidebar, getBreadcrumbs } from "./page-tree";
import type { SidebarNode } from "./page-tree";

const nodes: SidebarNode[] = [
  { id: "introduction", kind: "doc", label: "Introduction" },
  { kind: "break" },
  {
    items: [
      { id: "guides/forms", kind: "doc", label: "Forms" },
      {
        items: [{ id: "guides/routing", kind: "doc", label: "Routing" }],
        kind: "category",
        label: "Advanced",
      },
    ],
    kind: "category",
    label: "Guides",
  },
];

describe("flattenSidebar", () => {
  it("produces an ordered list with default-locale hrefs when no locale is given", () => {
    const flat = flattenSidebar(nodes, null);
    expect(flat.map((e) => e.href)).toEqual([
      "/docs/introduction",
      "/docs/guides/forms",
      "/docs/guides/routing",
    ]);
  });

  it("prefixes hrefs with the active locale", () => {
    const flat = flattenSidebar(nodes, "es");
    expect(flat[0].href).toBe("/es/docs/introduction");
    expect(flat[2].href).toBe("/es/docs/guides/routing");
  });

  it("records the ancestor category labels of each entry", () => {
    const flat = flattenSidebar(nodes, null);
    expect(flat.map((e) => e.parents)).toEqual([
      [],
      ["Guides"],
      ["Guides", "Advanced"],
    ]);
  });

  it("skips break nodes", () => {
    const flat = flattenSidebar(nodes, null);
    expect(flat).toHaveLength(3);
    expect(flat.map((e) => e.id)).toEqual([
      "introduction",
      "guides/forms",
      "guides/routing",
    ]);
  });
});

describe("findSidebarIndex", () => {
  it("returns -1 when slug is not in the tree", () => {
    expect(findSidebarIndex(flattenSidebar(nodes, null), "missing")).toBe(-1);
  });

  it("locates a deeply nested slug in declaration order", () => {
    expect(
      findSidebarIndex(flattenSidebar(nodes, null), "guides/routing")
    ).toBe(2);
  });
});

describe("getBreadcrumbs", () => {
  it("returns category ancestry and the current page", () => {
    expect(getBreadcrumbs(nodes, "guides/routing")).toEqual([
      { label: "Guides" },
      { label: "Advanced" },
      { href: "/docs/guides/routing", label: "Routing" },
    ]);
  });
});
