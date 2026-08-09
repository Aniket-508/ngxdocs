import { server } from "ngxdocs-mdx/runtime/server";

type GlobEntries = Record<string, unknown | (() => Promise<unknown>)>;
export interface BrowserDocMethods {
  path: string;
}
export type MacroDocEntry<
  Frontmatter = unknown,
  Extra = unknown,
> = Frontmatter & Extra & BrowserDocMethods;

export async function doc(args: {
  name?: string;
  base?: string;
  entries: GlobEntries;
}) {
  return server<Record<string, unknown>>().doc(
    args.name ?? "docs",
    args.base ?? "",
    args.entries as never
  );
}
export const docAsync = doc;
export async function meta(args: {
  name?: string;
  base?: string;
  entries: GlobEntries;
}) {
  return server<Record<string, unknown>>().meta(
    args.name ?? "meta",
    args.base ?? "",
    args.entries as never
  );
}
export async function docs(args: {
  docs: GlobEntries;
  meta?: GlobEntries;
  base?: string;
}) {
  return {
    docs: await doc({ base: args.base, entries: args.docs }),
    meta: await meta({ base: args.base, entries: args.meta ?? {} }),
  };
}
export const docsAsync = docs;
