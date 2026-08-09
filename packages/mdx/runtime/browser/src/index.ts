import type { Type } from "@angular/core";

export { MdxRuntime } from "ngxdocs-mdx";

export interface ClientLoaderOptions<
  _Doc,
  Props extends object | undefined = undefined,
> {
  id?: string;
  component?: Type<Props extends object ? Props : object>;
}

export interface ClientLoader<Doc> {
  preload(path: string): Promise<Doc>;
  load(path: string): Promise<Doc>;
  paths(): string[];
}

export function createClientLoader<
  Doc,
  Props extends object | undefined = undefined,
>(
  globEntries: Record<string, () => Promise<Doc>>,
  _options: ClientLoaderOptions<Doc, Props> = {}
): ClientLoader<Doc> {
  const normalized = new Map(
    Object.entries(globEntries).map(([path, loader]) => [
      path.replace(/^\.\//, ""),
      loader,
    ])
  );
  const cache = new Map<string, Promise<Doc>>();
  const load = (path: string): Promise<Doc> => {
    const key = path.replace(/^\.\//, "");
    const loader = normalized.get(key);
    if (!loader) {
      throw new Error(`[createClientLoader] ${key} is not available`);
    }
    const pending = cache.get(key) ?? loader();
    cache.set(key, pending);
    return pending;
  };
  return { load, paths: () => [...normalized.keys()], preload: load };
}

export function browser<Config = Record<string, unknown>>() {
  return {
    doc<Name extends keyof Config & string>(
      _name: Name,
      glob: Record<string, () => Promise<unknown>>
    ) {
      return {
        createClientLoader: <Props extends object | undefined = undefined>(
          options: ClientLoaderOptions<unknown, Props> = {}
        ) => createClientLoader(glob, { id: String(_name), ...options }),
        raw: glob,
      };
    },
  };
}
