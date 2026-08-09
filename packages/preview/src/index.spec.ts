import { describe, expect, it, vi } from "vitest";

import {
  configSchema,
  defineConfig,
  layoutConfigSchema,
  projectConfigSchema,
} from "../config/src/index";
import {
  createPreviewPlan,
  createPreviewStore,
  previewVitePlugin,
} from "./index";

describe("ngxdocs preview", () => {
  it("normalizes preview configuration", () => {
    const plan = createPreviewPlan({
      basePath: "/handbook/",
      contentDir: "content",
      port: 5000,
      root: "/project",
    });
    expect(plan.contentDir).toBe("/project/content");
    expect(plan.basePath).toBe("/handbook");
    expect(plan.url).toBe("http://localhost:5000");
  });

  it("publishes immutable revision snapshots", () => {
    const store = createPreviewStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    expect(store.replace([]).revision).toBe(1);
    expect(listener).toHaveBeenCalledOnce();
    unsubscribe();
    store.replace([]);
    expect(listener).toHaveBeenCalledOnce();
  });

  it("emits a Vite custom event for content updates", () => {
    const send = vi.fn();
    const plugin = previewVitePlugin({
      contentDir: "content",
      root: "/project",
    });
    plugin.handleHotUpdate({
      file: "/project/content/guide.md",
      server: { ws: { send } },
    });
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ event: "ngxdocs:content-update" })
    );
  });

  it("matches the public Fumadocs preview config schemas and defaults", () => {
    expect(defineConfig()).toEqual({});
    expect(configSchema.parse({})).toEqual({
      ai: { ratelimit: true },
      content: { unsafe_disableFileSystemChecks: false },
      layout: {},
    });
    expect(
      projectConfigSchema.parse({ dir: "content", name: "guide" })
    ).toEqual({
      dir: "content",
      name: "guide",
      watch: true,
    });
    expect(
      layoutConfigSchema.parse({ presets: { md: "flux" } }).presets?.md
    ).toBe("flux");
    expect(() => layoutConfigSchema.parse({ base: "invalid" })).toThrow();
  });
});
