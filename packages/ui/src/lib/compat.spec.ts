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
      ]),
    );
  });

  it("derives sidebar tabs and their first reachable pages", () => {
    const tabs = getSidebarTabs([
      {
        kind: "category",
        label: "Core concepts",
        items: [{ kind: "doc", id: "core/source", label: "Source" }],
      },
      { kind: "doc", id: "api", label: "API" },
    ]);
    expect(tabs).toEqual([
      {
        id: "core-concepts",
        label: "Core concepts",
        href: "/docs/core/source",
        items: [{ kind: "doc", id: "core/source", label: "Source" }],
      },
      {
        id: "api",
        label: "API",
        href: "/docs/api",
        items: [{ kind: "doc", id: "api", label: "API" }],
      },
    ]);
  });
});
