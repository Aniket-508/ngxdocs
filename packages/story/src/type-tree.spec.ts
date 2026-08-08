import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { storyTranslations } from "@ngxdocs/story/i18n";
import { createNextStory } from "@ngxdocs/story/next";
import { CompiledStory } from "@ngxdocs/story/vite/client";
import { story, transformStoryFile } from "@ngxdocs/story/vite";
import storyLoader from "@ngxdocs/story/webpack/story";
import { createTypeTree, sampleTypeNode, stringifyTypeNode, validateTypeNode } from "./type-tree";
import { createFileSystemCache, Story, typeNodeToSchema } from "./story";

describe("story type tree", () => {
  it("generates interactive controls from exported TypeScript types", () => {
    const tree = createTypeTree(
      'export interface ButtonArgs { label: string; tone?: "brand" | "neutral"; disabled: boolean }',
      "ButtonArgs",
    );
    expect(stringifyTypeNode(tree)).toContain("label: string");
    expect(validateTypeNode(tree, { label: "Build", disabled: false })).toBe(true);
    expect(sampleTypeNode(tree)).toEqual({ label: "text", disabled: false });
    expect(typeNodeToSchema(tree).properties?.["tone"].enum).toEqual(["brand", "neutral"]);
  });

  it("exposes Vite, Analog compatibility, client, loader, and i18n entrypoints", () => {
    expect(storyTranslations().keys).toEqual(["controls", "preview", "preset", "reset"]);
    expect(story().name).toBe("ngxdocs:story");
    expect(transformStoryFile("export const story = true", "button.story.ts").code).toContain(
      "@ngxdocs/story",
    );
    expect(CompiledStory).toBe(Story);
    const config = createNextStory()({ plugins: [] });
    expect(config.plugins).toHaveLength(1);

    let transformed = "";
    storyLoader.call(
      {
        resourcePath: "button.story.ts",
        cacheable: () => undefined,
        async: () => (_error?: Error, result?: string) => {
          transformed = result ?? "";
        },
      },
      "export const story = true",
    );
    expect(transformed).toContain("button.story.ts");
  });

  it("persists generated controls in the file-system cache", async () => {
    const directory = await mkdtemp(join(tmpdir(), "ngxdocs-story-cache-"));
    try {
      const cache = createFileSystemCache(directory);
      expect(await cache.get("missing")).toBeUndefined();
      await cache.set("button", { label: "Build" });
      await expect(cache.get("button")).resolves.toEqual({ label: "Build" });
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});
