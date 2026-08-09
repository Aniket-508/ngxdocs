import { isAbsolute, relative, resolve } from "node:path";

import type { WatchableSource } from "@ngxdocs/local-content";
import picomatch from "picomatch";
import type { Matcher } from "picomatch";
import type { Plugin, ViteDevServer } from "vite";

export type { WatchableSource } from "@ngxdocs/local-content";

interface RegisteredSource {
  source: WatchableSource;
  matcher: Matcher;
}

interface ViteRegistry {
  sources: Set<RegisteredSource>;
  server?: ViteDevServer;
}

// Vite's config and SSR graphs can instantiate this module independently.
// A process-wide registry keeps sources registered in either graph visible.
const REGISTRY_KEY = Symbol.for("ngxdocs.local-content.vite-registry");

function getRegistry(): ViteRegistry {
  const holder = globalThis as typeof globalThis & {
    [REGISTRY_KEY]?: ViteRegistry;
  };
  return (holder[REGISTRY_KEY] ??= { sources: new Set() });
}

/** Register a source with the Vite watcher installed by {@link localContentPlugin}. */
export function watchWithVite(source: WatchableSource): () => void {
  const registry = getRegistry();
  const entry: RegisteredSource = {
    matcher: picomatch([...source.include]),
    source,
  };
  registry.sources.add(entry);
  registry.server?.watcher.add(source.dir);
  return () => registry.sources.delete(entry);
}

export interface LocalContentPluginOptions {
  /** Reload the browser when runtime-loaded content changes. @default true */
  reload?: boolean;
}

/** Vite plugin that invalidates all registered local-content sources. */
export function localContentPlugin({
  reload = true,
}: LocalContentPluginOptions = {}): Plugin {
  return {
    apply: "serve",
    configureServer(server) {
      const registry = getRegistry();
      registry.server = server;
      for (const { source } of registry.sources) {
        server.watcher.add(source.dir);
      }

      const onChange = (file: string): void => {
        const absolutePath = resolve(file);
        let changed = false;
        for (const { source, matcher } of registry.sources) {
          const sourcePath = relative(source.dir, absolutePath);
          if (
            sourcePath.startsWith("..") ||
            isAbsolute(sourcePath) ||
            !matcher(sourcePath)
          ) {
            continue;
          }
          source.invalidateFile(absolutePath);
          changed = true;
        }
        if (changed && reload) {
          server.hot.send({ type: "full-reload" });
        }
      };

      for (const event of ["add", "change", "unlink"] as const) {
        server.watcher.on(event, onChange);
      }
      return () => {
        registry.server = undefined;
      };
    },
    name: "ngxdocs-local-content",
  };
}
