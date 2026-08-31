import "@angular/compiler";
import { describe, expect, it } from "vitest";

import { compileMdx } from "../compile/src/index";
import { rehypeKatex } from "../rehype-katex/src/index";
import { rehypeToc } from "../rehype-toc/src/index";
import { remarkHeading } from "../remark-heading/src/index";
import { remarkInclude } from "../remark-include/src/index";
import { remarkLlms } from "../remark-llms/src/index";
import { remarkMdxMermaid } from "../remark-mdx-mermaid/src/index";
import { remarkNpm } from "../remark-npm/src/index";
import { remarkStructure } from "../remark-structure/src/index";
import { remarkTs2js } from "../remark-ts2js/src/index";
import { applySatteriPreset, compileSatteriMarkdown } from "./index";

describe("Ngxdocs Sätteri preset", () => {
  it("resolves runtime and minimal presets without duplicating defaults", async () => {
    const runtime = await applySatteriPreset()("runtime");
    const minimal = await applySatteriPreset({ preset: "minimal" })("bundler");
    expect(runtime.outputFormat).toBe("function-body");
    expect(runtime.features.directive).toBe(true);
    expect(minimal.transforms).toHaveLength(0);
  });

  it("compiles Ngxdocs markdown with anchors, admonitions, and table wrappers", async () => {
    const result = await compileSatteriMarkdown(
      "# Hello world\n\n:::note Heads up\nAngular native.\n:::\n\n| A | B |\n| - | - |\n| 1 | 2 |"
    );
    expect(result.html).toContain('id="hello-world"');
    expect(result.html).toContain("admonition-note");
    expect(result.html).toContain("ngxdocs-table");
  });

  it("runs remark/rehype compatibility transforms and collects exported data", async () => {
    const result = await compileSatteriMarkdown(
      "# API\n\n!include shared.md\n\n$E=mc^2$\n\n```mermaid\ngraph TD; A-->B\n```",
      {
        transforms: [
          remarkHeading(),
          remarkInclude(),
          remarkLlms(),
          remarkMdxMermaid(),
          remarkStructure(),
          rehypeKatex(),
          rehypeToc(),
        ],
      }
    );
    expect(result.dependencies).toEqual(["shared.md"]);
    expect(result.data["headings"]).toEqual([{ depth: 1, title: "API" }]);
    expect(result.data["structuredData"]).toMatchObject({
      content: expect.stringContaining("API"),
    });
    expect(result.html).toContain("data-mermaid");
    expect(result.html).toContain('class="katex"');
    expect(result.data["toc"]).toEqual([
      { depth: 1, title: "API", url: "#api" },
    ]);
  });

  it("compiles output modules and supports npm and TypeScript code transforms", async () => {
    const result = await compileMdx({
      source:
        "```npm\ninstall ngxdocs\n```\n\n```ts\nconst count: number = 1\n```",
      transforms: [remarkNpm(), remarkTs2js()],
    });
    expect(result.code).toContain("export default");
    expect(result.html).toContain("pnpm install ngxdocs");
    expect(result.html).toContain("language-js");
    expect(result.html).not.toContain(": number");
  });
});
