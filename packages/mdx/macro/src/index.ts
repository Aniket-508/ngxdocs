import type { SchemaLike } from "ngxdocs-mdx/config";

export interface DocMacroFlags {
  body?: boolean;
  toc?: boolean;
  structuredData?: boolean;
}

export interface DocMacroOptions<T extends DocMacroFlags = DocMacroFlags> {
  dir?: string;
  schema?: SchemaLike;
  flags?: T;
}

export interface MetaMacroOptions {
  dir?: string;
  schema?: SchemaLike;
}
export interface DefineDocsOptions {
  docs?: DocMacroOptions;
  meta?: MetaMacroOptions;
}

export const MacroModuleId = "ngxdocs-mdx/macro";

export function macroId(config: string, name: string): string {
  return `${MacroModuleId}?config=${encodeURIComponent(config)}&name=${encodeURIComponent(name)}`;
}

export function parseMacroId(
  id: string
): { config: string; name: string } | undefined {
  if (!id.startsWith(`${MacroModuleId}?`)) {
    return undefined;
  }
  const params = new URLSearchParams(id.slice(id.indexOf("?") + 1));
  const config = params.get("config");
  const name = params.get("name");
  return config && name ? { config, name } : undefined;
}

export function defineDocs<T extends DefineDocsOptions>(
  options: T = {} as T
): T {
  return Object.freeze(options);
}

export function defineCollections<
  T extends Record<string, DocMacroOptions | MetaMacroOptions>,
>(options: T = {} as T): T {
  return Object.freeze(options);
}
