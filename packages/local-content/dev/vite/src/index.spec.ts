import type { LocalSource } from "@ngxdocs/local-content";
import type { ViteDevServer } from "vite";
import { describe, expect, it, vi } from "vitest";

import { localContentPlugin, watchWithVite } from "./index";

describe("local-content Vite integration", () => {
  it("watches registered sources, invalidates matching files, and reloads", () => {
    const invalidateFile = vi.fn();
    const source = {
      dir: "/workspace/docs",
      include: ["**/*.md"],
      invalidateFile,
    } as unknown as LocalSource<unknown, unknown>;
    const disposeSource = watchWithVite(source);
    const listeners = new Map<string, (file: string) => void>();
    const add = vi.fn();
    const send = vi.fn();
    const server = {
      hot: { send },
      watcher: {
        add,
        on: (event: string, listener: (file: string) => void) => {
          listeners.set(event, listener);
        },
      },
    } as unknown as ViteDevServer;
    const plugin = localContentPlugin();
    const configure = plugin.configureServer as (
      value: ViteDevServer
    ) => (() => void) | void;
    const disposePlugin = configure(server);

    listeners.get("change")?.("/workspace/docs/guide/index.md");
    listeners.get("change")?.("/workspace/other/index.md");

    expect(add).toHaveBeenCalledWith(source.dir);
    expect(invalidateFile).toHaveBeenCalledOnce();
    expect(invalidateFile).toHaveBeenCalledWith(
      "/workspace/docs/guide/index.md"
    );
    expect(send).toHaveBeenCalledWith({ type: "full-reload" });
    disposeSource();
    disposePlugin?.();
  });
});
