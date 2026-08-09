import { isAbsolute, relative, resolve, sep } from "node:path";

import type { ModuleNode, Plugin, ViteDevServer } from "vite";

export const VIRTUAL_DATA_PREFIX = "virtual:ngxdocs/" as const;

export type VirtualDataId = `${typeof VIRTUAL_DATA_PREFIX}${string}`;

export interface VirtualDataDefinition<Data> {
  readonly id: VirtualDataId;
  readonly load: () => Data | Promise<Data>;
  readonly watch?: readonly string[];
}

export interface VirtualDataPluginOptions {
  eventName?: string;
}

export function defineVirtualData<const Data>(
  definition: VirtualDataDefinition<Data>
): VirtualDataDefinition<Data> {
  return definition;
}

export function resolvedVirtualDataId(id: VirtualDataId): `\0${VirtualDataId}` {
  return `\0${id}`;
}

export function serializeVirtualData(data: unknown): string {
  const value = JSON.stringify(data, (_key, item: unknown) => {
    if (item instanceof Date) {
      return item.toISOString();
    }
    if (typeof item === "bigint") {
      return item.toString();
    }
    return item;
  }).replaceAll("<", String.raw`\u003c`);
  return `const data = ${value};\nexport default data;\n`;
}

export function virtualDataPlugin(
  definitions: readonly VirtualDataDefinition<unknown>[],
  options: VirtualDataPluginOptions = {}
): Plugin {
  const byPublicId = new Map(
    definitions.map((definition) => [definition.id, definition])
  );
  const byResolvedId = new Map(
    definitions.map((definition) => [
      resolvedVirtualDataId(definition.id),
      definition,
    ])
  );
  let server: ViteDevServer | undefined;

  return {
    buildStart() {
      for (const definition of definitions) {
        for (const file of definition.watch ?? []) {
          this.addWatchFile(file);
        }
      }
    },
    configureServer(value) {
      server = value;
      const watched = definitions.flatMap(
        (definition) => definition.watch ?? []
      );
      if (watched.length > 0) {
        value.watcher.add(watched);
      }
    },
    enforce: "pre",
    handleHotUpdate(context) {
      const affected = definitions.filter((definition) =>
        (definition.watch ?? []).some((path) => isWithin(path, context.file))
      );
      if (affected.length === 0) {
        return;
      }

      const modules: ModuleNode[] = [];
      for (const definition of affected) {
        const module = context.server.moduleGraph.getModuleById(
          resolvedVirtualDataId(definition.id)
        );
        if (!module) {
          continue;
        }
        context.server.moduleGraph.invalidateModule(module);
        modules.push(module);
      }
      server?.ws.send({
        data: { file: context.file, modules: affected.map(({ id }) => id) },
        event: options.eventName ?? "ngxdocs:vite-data-update",
        type: "custom",
      });
      return [...context.modules, ...modules];
    },
    async load(id) {
      const definition = byResolvedId.get(id as `\0${VirtualDataId}`);
      if (!definition) {
        return undefined;
      }
      return serializeVirtualData(await definition.load());
    },
    name: "ngxdocs:vite-data",
    resolveId(id) {
      return byPublicId.has(id as VirtualDataId)
        ? resolvedVirtualDataId(id as VirtualDataId)
        : undefined;
    },
  };
}

function isWithin(parent: string, file: string): boolean {
  const root = resolve(parent);
  const value = relative(root, resolve(file));
  return (
    value === "" ||
    (value !== ".." && !value.startsWith(`..${sep}`) && !isAbsolute(value))
  );
}
