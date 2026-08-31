import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { rendererFromSerialized } from "ngxdocs-obsidian/client";
import { localContentPlugin, watchWithVite } from "ngxdocs-obsidian/dev/vite";
import { watchWithDevServer } from "ngxdocs-obsidian/dev/ws";
import {
  ObsidianCallout,
  ObsidianCalloutBody,
  ObsidianCalloutTitle,
} from "ngxdocs-obsidian/ui";
import { afterEach, describe, expect, it } from "vitest";

import {
  frontmatterSchema,
  obsidian,
  transformObsidianMarkdown,
} from "./index";

const temporary: string[] = [];
afterEach(async () =>
  Promise.all(
    temporary
      .splice(0)
      .map((path) => rm(path, { force: true, recursive: true }))
  )
);

describe("Obsidian adapter", () => {
  it("transforms links, embeds, callouts, comments, and block identifiers", () => {
    const result = transformObsidianMarkdown(
      "[[Guide|Read]]\n![[hero.png|Hero]]\n%%draft%%\n> [!NOTE] Native\n> Angular works.\nParagraph ^block",
      {
        resolveAsset: () => "/assets/hero.png",
        resolveLink: () => ({ slug: "guides/start", title: "Guide" }),
      }
    );
    expect(result.markdown).toContain("[Read](/guides/start)");
    expect(result.markdown).toContain("![Hero](/assets/hero.png)");
    expect(result.markdown).toContain(":::note Native");
    expect(result.markdown).toContain('<span id="block"></span>');
    expect(result.markdown).not.toContain("draft");
  });

  it("scans a vault, resolves aliases, and invalidates cached files", async () => {
    const vault = await mkdtemp(join(tmpdir(), "ngxdocs-obsidian-"));
    temporary.push(vault);
    await mkdir(join(vault, "guides"));
    await writeFile(
      join(vault, "guides", "start.md"),
      "---\ntitle: Start\naliases: Setup\n---\n# Start\n\n[[Setup]]"
    );
    const source = obsidian({ vault });
    expect(source.dir).toBe(vault);
    expect(source.include).toEqual(["**/*.md"]);
    expect((await source.load()).getPage("guides/start")?.body).toContain(
      "[Start](/guides/start)"
    );
    expect(source.resolve("Setup")?.slug).toBe("guides/start");
    await writeFile(
      join(vault, "guides", "start.md"),
      "---\ntitle: Changed\n---\nUpdated"
    );
    source.invalidate("guides/start.md");
    expect((await source.load()).getPage("guides/start")?.title).toBe(
      "Changed"
    );
  });

  it("serializes renderers and exposes Angular UI and dev adapters", async () => {
    const renderer = rendererFromSerialized({
      filePath: "guide.md",
      markdown: "## Install\n\nUse Angular.",
    });
    expect(renderer.renderSync()).toMatchObject({
      body: expect.stringContaining("<h2>Install</h2>"),
      toc: [{ id: "install", title: "Install" }],
    });
    expect((await renderer.render()).body).toContain("Angular");
    expect(renderer.serialize().structuredData?.headings).toHaveLength(1);
    expect(frontmatterSchema.parse({ title: "Guide" }).title).toBe("Guide");
    expect([
      ObsidianCallout,
      ObsidianCalloutTitle,
      ObsidianCalloutBody,
    ]).toSatisfy((components: unknown[]) =>
      components.every((component) => typeof component === "function")
    );
    expect([localContentPlugin, watchWithVite, watchWithDevServer]).toSatisfy(
      (adapters: unknown[]) =>
        adapters.every((adapter) => typeof adapter === "function")
    );
  });
});
