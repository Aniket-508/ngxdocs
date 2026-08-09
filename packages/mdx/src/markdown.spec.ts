import "@angular/compiler";
import { Marked } from "marked";

import {
  compileMdxRuntime,
  createMarkdownPreset,
  generateMdxSourceConfig,
} from "./index";

describe("Markdown preset", () => {
  it("renders callouts, tabs, and steps", async () => {
    const parser = new Marked(...createMarkdownPreset());
    const html = await parser.parse(
      `:::tip\nShip it.\n:::\n\n<Steps>\n<Step title="Install">Run pnpm.</Step>\n</Steps>`
    );
    expect(html).toContain("admonition-tip");
    expect(html).toContain("doc-steps");
    expect(html).toContain("Install");
  });
});

describe("MDX runtime", () => {
  it("executes trusted scope, ESM exports, components, and plugin pipelines", async () => {
    const document = await compileMdxRuntime(
      'export const label = "Angular";\n\n# {{ label }}\n\n<Demo count={2 + 1} enabled />',
      {
        components: { Demo: class Demo {} as never },
        rehypePlugins: [
          {
            name: "rehype",
            transform: (value) => value.replace("<h1>", '<h1 data-doc="true">'),
          },
        ],
        remarkPlugins: [
          {
            name: "remark",
            transform: (value) => value.replace("Angular", "Analog"),
          },
        ],
      }
    );
    expect(document.exports["label"]).toBe("Angular");
    expect(document.segments[0]).toMatchObject({ kind: "html" });
    expect(document.segments[1]).toMatchObject({
      inputs: { count: 3, enabled: true },
      kind: "component",
      name: "Demo",
    });
  });

  it("generates source configuration", () => {
    expect(generateMdxSourceConfig({ contentDir: "content" })).toContain(
      'export const contentDir = "content"'
    );
  });
});
