import { marked } from "marked";
import { z } from "zod";

export type ResolvedPlugin = unknown | [unknown, unknown];
export type ResolvePlugins =
  | ResolvedPlugin[]
  | ((plugins: ResolvedPlugin[]) => ResolvedPlugin[]);

export function resolvePlugins(
  defaults: (plugins: ResolvedPlugin[]) => (ResolvedPlugin | false)[],
  options: ResolvePlugins = []
): ResolvedPlugin[] {
  const list = defaults(Array.isArray(options) ? options : []).filter(
    (plugin): plugin is ResolvedPlugin => plugin !== false
  );
  return typeof options === "function" ? options(list) : list;
}

export function resolvePlugin<Options>(
  plugin: unknown,
  options: Options | boolean,
  defaultOptions?: Options
): ResolvedPlugin | false {
  if (typeof options === "boolean") {
    return options ? [plugin, defaultOptions] : false;
  }
  return [plugin, { ...asObject(defaultOptions), ...asObject(options) }];
}

export interface SerializableTocItem {
  title: string;
  url: string;
  depth: number;
}

export type SerializableTOC = SerializableTocItem[];

export interface StructuredData {
  headings: { id: string; content: string }[];
  contents: { heading?: string; content: string }[];
}

export interface ContentCollectionsContext {
  cache<Key, Value>(
    key: Key,
    factory: (key: Key) => Value | Promise<Value>
  ): Promise<Value>;
}

export interface TransformOptions {
  remarkPlugins?: ResolvePlugins;
  rehypePlugins?: ResolvePlugins;
  /** @deprecated Use remarkStructureOptions instead. */
  generateStructuredData?: boolean;
  remarkStructureOptions?: boolean | Record<string, unknown>;
  rehypeCodeOptions?: boolean | Record<string, unknown>;
  remarkHeadingOptions?: boolean | Record<string, unknown>;
  remarkImageOptions?: boolean | Record<string, unknown>;
  remarkCodeTabOptions?: boolean | Record<string, unknown>;
  [key: string]: unknown;
}

export interface TransformDocument {
  _meta: Record<string, unknown>;
  content: string;
  [key: string]: unknown;
}

export async function transformMDX<Document extends TransformDocument>(
  document: Document,
  context: ContentCollectionsContext,
  options: TransformOptions = {}
): Promise<
  Document & {
    body: string;
    toc: SerializableTOC;
    structuredData: StructuredData;
  }
> {
  return context.cache({ document, type: "ngxdocs" }, async () => {
    const headingsEnabled = options.remarkHeadingOptions !== false;
    const structureEnabled =
      options.remarkStructureOptions !== false &&
      options.generateStructuredData !== false;
    const { toc, structuredData } = analyzeMarkdown(
      document.content,
      headingsEnabled
    );
    const rendered = await marked.parse(document.content, {
      async: true,
      gfm: true,
    });
    const body = headingsEnabled ? addHeadingIds(rendered, toc) : rendered;
    return {
      ...document,
      body,
      structuredData: structureEnabled
        ? structuredData
        : { contents: [], headings: [] },
      toc: headingsEnabled ? toc : [],
    };
  });
}

export const metaSchema = z.object(createMetaSchema(z));
export const frontmatterSchema = z.object(createDocSchema(z));

export function createDocSchema(factory: typeof z) {
  return {
    _openapi: factory.record(factory.string(), factory.any()).optional(),
    description: factory.string().optional(),
    full: factory.boolean().optional(),
    icon: factory.string().optional(),
    title: factory.string(),
  };
}

export function createMetaSchema(factory: typeof z) {
  return {
    defaultOpen: factory.boolean().optional(),
    description: factory.string().optional(),
    icon: factory.string().optional(),
    pages: factory.array(factory.string()).optional(),
    root: factory.boolean().optional(),
    title: factory.string().optional(),
  };
}

function analyzeMarkdown(
  source: string,
  includeHeadings: boolean
): {
  toc: SerializableTOC;
  structuredData: StructuredData;
} {
  const toc: SerializableTOC = [];
  const structuredData: StructuredData = { contents: [], headings: [] };
  const used = new Map<string, number>();
  let heading: string | undefined;

  for (const block of source.split(/\n\s*\n/)) {
    const line = block.trim();
    if (!line || line.startsWith("```")) {
      continue;
    }
    const match = /^(#{1,6})\s+(.+?)\s*#*$/.exec(line);
    if (match && includeHeadings) {
      const title = stripMarkdown(match[2]);
      const base = slugify(title);
      const count = used.get(base) ?? 0;
      used.set(base, count + 1);
      heading = count === 0 ? base : `${base}-${count}`;
      toc.push({ depth: match[1].length, title, url: `#${heading}` });
      structuredData.headings.push({ content: title, id: heading });
      continue;
    }
    const content = stripMarkdown(line.replaceAll(/\n+/g, " "));
    if (content) {
      structuredData.contents.push({ content, heading });
    }
  }

  return { structuredData, toc };
}

function stripMarkdown(value: string): string {
  return value.replaceAll(/[*_`[\]<>]/g, "").trim();
}

function addHeadingIds(html: string, toc: SerializableTOC): string {
  let index = 0;
  return html.replaceAll(
    /<h([1-6])>([\s\S]*?)<\/h\1>/g,
    (_match, depth: string, content: string) => {
      const item = toc[index++];
      const id = item?.url.startsWith("#") ? item.url.slice(1) : "";
      return `<h${depth}${id ? ` id="${id}"` : ""}>${content}</h${depth}>`;
    }
  );
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}]+/gu, "-")
    .replaceAll(/^-|-$/g, "");
}

function asObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}
