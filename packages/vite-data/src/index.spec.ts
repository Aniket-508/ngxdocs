import { describe, expect, it, vi } from "vitest";
import type { Plugin } from "vite";
import {
  defineVirtualData,
  resolvedVirtualDataId,
  serializeVirtualData,
  virtualDataPlugin,
} from "./index.js";

function hook(plugin: Plugin, name: "resolveId" | "load"): (...args: never[]) => unknown {
  const value = plugin[name];
  if (typeof value === "function") return value as (...args: never[]) => unknown;
  if (value && typeof value === "object") return value.handler as (...args: never[]) => unknown;
  throw new Error(`Missing ${name} hook`);
}

describe("typed virtual data", () => {
  it("resolves and serializes a typed module", async () => {
    const definition = defineVirtualData({
      id: "virtual:ngxdocs/test",
      load: () => ({ count: 2, unsafe: "</script>", size: 4n }),
    });
    const plugin = virtualDataPlugin([definition]);
    const resolved = resolvedVirtualDataId(definition.id);

    expect(await hook(plugin, "resolveId").call({}, definition.id)).toBe(resolved);
    expect(await hook(plugin, "load").call({}, resolved)).toBe(
      'const data = {"count":2,"unsafe":"\\u003c/script>","size":"4"};\nexport default data;\n',
    );
    expect(await hook(plugin, "resolveId").call({}, "virtual:other/test")).toBeUndefined();
  });

  it("serializes dates and registers watched paths", () => {
    expect(serializeVirtualData({ at: new Date("2026-08-08T00:00:00.000Z") })).toContain(
      '"2026-08-08T00:00:00.000Z"',
    );
    const add = vi.fn();
    const plugin = virtualDataPlugin([
      defineVirtualData({ id: "virtual:ngxdocs/watch", watch: ["content"], load: () => [] }),
    ]);
    if (typeof plugin.configureServer !== "function") throw new Error("Missing server hook");
    plugin.configureServer({ watcher: { add } } as never);
    expect(add).toHaveBeenCalledWith(["content"]);
  });

  it("registers build watches and invalidates affected virtual modules during HMR", async () => {
    const module = { id: "virtual-module" };
    const addWatchFile = vi.fn();
    const invalidateModule = vi.fn();
    const send = vi.fn();
    const watcher = { add: vi.fn() };
    const plugin = virtualDataPlugin(
      [
        defineVirtualData({
          id: "virtual:ngxdocs/watch",
          watch: ["/project/content"],
          load: () => [],
        }),
      ],
      { eventName: "docs:update" },
    );
    const server = {
      watcher,
      moduleGraph: {
        getModuleById: vi.fn(() => module),
        invalidateModule,
      },
      ws: { send },
    };
    if (typeof plugin.configureServer !== "function") throw new Error("Missing server hook");
    plugin.configureServer(server as never);
    if (typeof plugin.buildStart !== "function") throw new Error("Missing build hook");
    await plugin.buildStart.call({ addWatchFile } as never, {} as never);
    if (typeof plugin.handleHotUpdate !== "function") throw new Error("Missing HMR hook");
    const result = await plugin.handleHotUpdate.call(
      {} as never,
      {
        file: "/project/content/guide.md",
        modules: [],
        server,
      } as never,
    );

    expect(addWatchFile).toHaveBeenCalledWith("/project/content");
    expect(invalidateModule).toHaveBeenCalledWith(module);
    expect(send).toHaveBeenCalledWith({
      type: "custom",
      event: "docs:update",
      data: { file: "/project/content/guide.md", modules: ["virtual:ngxdocs/watch"] },
    });
    expect(result).toEqual([module]);
  });
});
