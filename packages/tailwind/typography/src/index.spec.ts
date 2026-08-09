import { compile } from "tailwindcss";
import { describe, expect, it } from "vitest";

import typography from "./index";

describe("typography plugin", () => {
  it("generates prose components and element variants", async () => {
    const compiler = await compile(
      '@plugin "typography"; @tailwind utilities;',
      {
        loadModule: async () => ({
          base: import.meta.dirname,
          module: typography,
          path: "typography",
        }),
      }
    );
    const css = compiler.build(["prose", "prose-sm", "prose-h1:underline"]);

    expect(css).toContain(".prose {");
    expect(css).toContain(".prose-sm {");
    expect(css).toContain(String.raw`prose-h1\:underline`);
  });

  it("matches Fumadocs scaling, table, and small-modifier output", async () => {
    const compiler = await compile(
      '@plugin "typography"; @tailwind utilities;',
      {
        loadModule: async () => ({
          base: import.meta.dirname,
          module: typography,
          path: "typography",
        }),
      }
    );
    const css = compiler.build(["prose", "prose-sm"]);
    expect(css).toContain("--tw-prose-size: 1;");
    expect(css).toContain("font-size: calc(1rem * var(--tw-prose-size));");
    expect(css).toContain("line-height: calc(1.75rem * var(--tw-prose-size));");
    expect(css).toContain("padding: calc(3px * var(--tw-prose-size));");
    expect(css).toContain("border: solid 1px;");
    const small = css.slice(css.indexOf(".prose-sm"));
    expect(small).toContain("--tw-prose-size: 0.875;");
    expect(small).toContain("font-weight: 450;");
    expect(small).not.toContain("font-weight: 900;");
  });

  it("supports custom class names like the reference plugin", async () => {
    const compiler = await compile(
      '@plugin "typography"; @tailwind utilities;',
      {
        loadModule: async () => ({
          base: import.meta.dirname,
          module: typography({ className: "content" }),
          path: "typography",
        }),
      }
    );
    const css = compiler.build(["content", "content-sm"]);
    expect(css).toContain(".content {");
    expect(css).toContain(".content-sm {");
    expect(css).not.toContain(".prose-sm {");
  });
});
