import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { storyTranslations } from "@ngxdocs/story/i18n";
import { createNextStory } from "@ngxdocs/story/next";
import { story, transformStoryFile } from "@ngxdocs/story/vite";
import { CompiledStory } from "@ngxdocs/story/vite/client";
import storyLoader from "@ngxdocs/story/webpack/story";
import { describe, expect, it } from "vitest";

import { Story, createFileSystemCache, typeNodeToSchema } from "./story";
import {
  createTypeTree,
  sampleTypeNode,
  stringifyTypeNode,
  validateTypeNode,
} from "./type-tree";

describe("story type tree", () => {
  it("generates interactive controls from exported TypeScript types", () => {
    const tree = createTypeTree(
      'export interface ButtonArgs { label: string; tone?: "brand" | "neutral"; disabled: boolean }',
      "ButtonArgs"
    );
    expect(stringifyTypeNode(tree)).toContain("label: string");
    expect(validateTypeNode(tree, { disabled: false, label: "Build" })).toBe(
      true
    );
    expect(sampleTypeNode(tree)).toEqual({ disabled: false, label: "text" });
    expect(typeNodeToSchema(tree).properties?.["tone"].enum).toEqual([
      "brand",
      "neutral",
    ]);
  });

  it("exposes Vite, Analog compatibility, client, loader, and i18n entrypoints", () => {
    expect(storyTranslations().keys).toEqual([
      "controls",
      "preview",
      "preset",
      "reset",
    ]);
    expect(story().name).toBe("ngxdocs:story");
    expect(
      transformStoryFile("export const story = true", "button.story.ts").code
    ).toContain("@ngxdocs/story");
    expect(CompiledStory).toBe(Story);
    const config = createNextStory()({ plugins: [] });
    expect(config.plugins).toHaveLength(1);

    let transformed = "";
    storyLoader.call(
      {
        async: () => (_error?: Error, result?: string) => {
          transformed = result ?? "";
        },
        cacheable: () => undefined,
        resourcePath: "button.story.ts",
      },
      "export const story = true"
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
      await rm(directory, { force: true, recursive: true });
    }
  });
});
