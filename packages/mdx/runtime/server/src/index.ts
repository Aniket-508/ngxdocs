import type { DocData, DocMethods, FileInfo, MetaMethods } from "ngxdocs-mdx/runtime/types";

type GlobEntries<T> = Record<string, T | (() => Promise<T>)>;

export type DocCollectionEntry<Frontmatter = Record<string, unknown>> = Frontmatter &
  DocData &
  DocMethods;
export type MetaCollectionEntry<Data = Record<string, unknown>> = Data & MetaMethods;

function info(path: string, base: string): FileInfo {
  const normalized = path.startsWith("./") ? path.slice(2) : path;
  return { path: normalized, fullPath: `${base.replace(/\/$/, "")}/${normalized}` };
}

async function resolveEntry<T>(entry: T | (() => Promise<T>)): Promise<T> {
  return typeof entry === "function" ? (entry as () => Promise<T>)() : entry;
}

export function server<Config = Record<string, unknown>>() {
  return {
    async doc<Name extends keyof Config & string, T extends Record<string, unknown>>(
      _name: Name,
      base: string,
      glob: GlobEntries<T>,
    ): Promise<Array<DocCollectionEntry<T>>> {
      return Promise.all(
        Object.entries(glob).map(async ([path, loader]) => {
          const loaded = await resolveEntry(loader);
          const file = info(path, base);
          const exports = loaded as Record<string, unknown>;
          return {
            ...loaded,
            info: file,
            body: exports["default"],
            toc: exports["toc"] as readonly unknown[] | undefined,
            structuredData: exports["structuredData"],
            _exports: exports,
          } as DocCollectionEntry<T>;
        }),
      );
    },
    async meta<Name extends keyof Config & string, T extends Record<string, unknown>>(
      _name: Name,
      base: string,
      glob: GlobEntries<T>,
    ): Promise<Array<MetaCollectionEntry<T>>> {
      return Promise.all(
        Object.entries(glob).map(async ([path, loader]) => ({
          ...(await resolveEntry(loader)),
          info: info(path, base),
        })),
      );
    },
  };
}

export function toFumadocsSource<T>(entries: T): T {
  return entries;
}
