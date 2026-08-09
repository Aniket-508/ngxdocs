import { describe, expect, it } from "vitest";

import { UI_MDX_COMPONENTS, getSidebarTabs } from "./compat";

describe("Fumadocs UI compatibility surface", () => {
  it("publishes a complete Angular MDX component registry", () => {
    expect(Object.keys(UI_MDX_COMPONENTS)).toEqual(
      expect.arrayContaining([
        "Accordion",
        "Callout",
        "CodeBlock",
        "DynamicCodeBlock",
        "ImageZoom",
        "Tabs",
        "TypeTable",
      ])
    );
  });

  it("derives sidebar tabs and their first reachable pages", () => {
    const tabs = getSidebarTabs([
      {
        items: [{ id: "core/source", kind: "doc", label: "Source" }],
        kind: "category",
        label: "Core concepts",
      },
      { id: "api", kind: "doc", label: "API" },
    ]);
    expect(tabs).toEqual([
      {
        href: "/docs/core/source",
        id: "core-concepts",
        items: [{ id: "core/source", kind: "doc", label: "Source" }],
        label: "Core concepts",
      },
      {
        href: "/docs/api",
        id: "api",
        items: [{ id: "api", kind: "doc", label: "API" }],
        label: "API",
      },
    ]);
  });
});
