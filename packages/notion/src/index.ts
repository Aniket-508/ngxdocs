import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import { createSource } from "ngxdocs-core";
import type { DocsContentFile, DocsSource, DocsTocItem } from "ngxdocs-core";

export interface NotionRichText {
  plain_text?: string;
  href?: string | null;
  annotations?: {
    bold?: boolean;
    italic?: boolean;
    code?: boolean;
    strikethrough?: boolean;
    underline?: boolean;
  };
  text?: { content?: string; link?: { url?: string } | null };
}

export interface NotionBlock {
  id: string;
  type: string;
  has_children?: boolean;
  children?: NotionBlock[];
  [key: string]: unknown;
}

export interface NotionPage {
  id: string;
  url?: string;
  properties?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface NotionClientLike {
  dataSources: {
    query(input: {
      data_source_id: string;
      start_cursor?: string;
      page_size?: number;
      result_type?: "page";
      [key: string]: unknown;
    }): Promise<{
      results: NotionPage[];
      has_more?: boolean;
      next_cursor?: string | null;
      request_status?: { type?: string };
    }>;
  };
  blocks: {
    retrieve?(input: { block_id: string }): Promise<NotionBlock>;
    children: {
      list(input: {
        block_id: string;
        start_cursor?: string;
        page_size?: number;
      }): Promise<{
        results: NotionBlock[];
        has_more?: boolean;
        next_cursor?: string | null;
      }>;
    };
  };
  pages?: {
    retrieve(input: { page_id: string }): Promise<NotionPage>;
  };
}

export type NotionQuery = Record<string, unknown>;

export interface NotionPropertyMap {
  title?: string;
  slug?: string;
  description?: string;
}

export interface NotionSourceOptions {
  client: NotionClientLike;
  dataSourceId: string;
  blockConcurrency?: number;
  basePath?: string;
  baseDir?: string;
  propertyMap?: NotionPropertyMap;
  properties?: NotionPropertyMap;
  query?: NotionQuery;
  generatePath?: (
    page: NotionPage,
    info: NotionPageInfo
  ) => string | Promise<string>;
}

export type CreateNotionOptions = NotionSourceOptions;

export interface LoadedNotionPage {
  page: NotionPage;
  blocks: NotionBlock[];
  title: string;
  slug: string;
  description: string;
}

export interface NotionPageLoaded {
  page: NotionPage;
  blocks: NotionBlock[];
}

export interface NotionPageInfo {
  title: string;
  description?: string;
  slugs: string[];
}

export interface NotionStructuredData {
  headings: { id: string; content: string }[];
  contents: { heading?: string; content: string }[];
}

export interface NotionPageData {
  id: string;
  notion: NotionPage;
  title: string;
  description?: string;
  icon?: string;
  load(): Promise<NotionPageLoaded>;
  structuredData(): Promise<NotionStructuredData>;
}

export interface NotionVirtualPage {
  type: "page";
  path: string;
  slugs: string[];
  data: NotionPageData;
}

export interface NotionSource {
  readonly $inferPage: NotionPageData;
  readonly client: NotionClientLike;
  readonly dataSourceId: string;
  load(): Promise<readonly LoadedNotionPage[]>;
  getBlocks(pageId: string): Promise<NotionBlock[]>;
  dynamicSource(options?: Partial<NotionSourceOptions>): {
    files(): Promise<NotionVirtualPage[]>;
  };
  toDocsSource(): Promise<DocsSource>;
  invalidate(): void;
}

export type NotionIntegration = NotionSource;

export function createNotion(options: NotionSourceOptions): NotionSource {
  const concurrency = options.blockConcurrency ?? 4;
  if (!Number.isInteger(concurrency) || concurrency < 1) {
    throw new Error("blockConcurrency must be a positive integer");
  }
  let cached: Promise<readonly LoadedNotionPage[]> | undefined;

  const load = (): Promise<readonly LoadedNotionPage[]> => {
    cached ??= queryAllPages(
      options.client,
      options.dataSourceId,
      options.query
    ).then(async (pages) => {
      const blocks = await mapConcurrent(pages, concurrency, (page) =>
        fetchChildren(options.client, page.id)
      );
      const slugs = new Set<string>();
      return pages.map((page, index) => {
        const properties = options.properties ?? options.propertyMap;
        const title =
          readProperty(page, properties?.title ?? "Name") || "Untitled";
        const slug = normalizeSlug(
          readProperty(page, properties?.slug ?? "Slug") || title
        );
        if (!slug || slugs.has(slug)) {
          throw new Error(
            `Duplicate or empty Notion slug: ${slug || "(empty)"}`
          );
        }
        slugs.add(slug);
        return {
          blocks: blocks[index],
          description: readProperty(
            page,
            properties?.description ?? "Description"
          ),
          page,
          slug,
          title,
        };
      });
    });
    return cached;
  };

  return {
    $inferPage: undefined as never,
    client: options.client,
    dataSourceId: options.dataSourceId,
    dynamicSource(sourceOptions = {}) {
      return {
        async files() {
          const effective = { ...options, ...sourceOptions };
          const pages = await load();
          const seenPaths = new Map<string, string>();
          return Promise.all(
            pages.map(async (entry) => {
              const slugs = entry.slug.split("/").filter(Boolean);
              const info: NotionPageInfo = {
                description: entry.description || undefined,
                slugs,
                title: entry.title,
              };
              const generated = effective.generatePath
                ? await effective.generatePath(entry.page, info)
                : `${slugs.join("/") || "index"}.mdx`;
              const path = resolveVirtualPath(effective.baseDir, generated);
              const duplicate = seenPaths.get(path);
              if (duplicate) {
                throw new Error(
                  `[@ngxdocs/notion] Pages "${duplicate}" and "${entry.page.id}" resolve to the same virtual path: ${path}`
                );
              }
              seenPaths.set(path, entry.page.id);
              const loaded = Promise.resolve({
                blocks: entry.blocks,
                page: entry.page,
              });
              const data: NotionPageData = {
                description: entry.description || undefined,
                icon: readPageIcon(entry.page),
                id: entry.page.id,
                load: () => loaded,
                notion: entry.page,
                async structuredData() {
                  return blocksToStructuredData((await loaded).blocks);
                },
                title: entry.title,
              };
              return { data, path, slugs, type: "page" };
            })
          );
        },
      };
    },
    getBlocks(pageId) {
      return fetchChildren(options.client, pageId);
    },
    invalidate() {
      cached = undefined;
    },
    load,
    async toDocsSource() {
      const files: DocsContentFile[] = (await load()).map((entry, order) => ({
        attributes: {
          description: entry.description,
          notionId: entry.page.id,
          notionUrl: entry.page.url,
          order,
          title: entry.title,
        },
        content: blocksToPlainText(entry.blocks),
        filename: `${entry.slug}.md`,
        slug: entry.slug,
        toc: blocksToToc(entry.blocks),
      }));
      return createSource(files, { basePath: options.basePath });
    },
  };
}

export function isNotionPageData(value: unknown): value is NotionPageData {
  const page = value as Partial<NotionPageData> | undefined;
  return Boolean(
    page &&
    typeof page.id === "string" &&
    page.notion &&
    typeof page.load === "function"
  );
}

export function richTextToPlainText(
  value: readonly NotionRichText[] | undefined
): string {
  return (value ?? [])
    .map((item) => item.plain_text ?? item.text?.content ?? "")
    .join("");
}

export function blocksToPlainText(blocks: readonly NotionBlock[]): string {
  const lines: string[] = [];
  for (const block of blocks) {
    const richText = blockRichText(block);
    const text = richTextToPlainText(richText);
    if (text) {
      lines.push(text);
    }
    if (block.children?.length) {
      lines.push(blocksToPlainText(block.children));
    }
  }
  return lines.filter(Boolean).join("\n\n");
}

export function blocksToToc(blocks: readonly NotionBlock[]): DocsTocItem[] {
  const items: DocsTocItem[] = [];
  for (const block of flattenBlocks(blocks)) {
    const match = /^heading_([1-3])$/.exec(block.type);
    if (!match) {
      continue;
    }
    const text = richTextToPlainText(blockRichText(block));
    if (text) {
      items.push({ id: slugify(text), level: Number(match[1]), text });
    }
  }
  return items;
}

export const blocksToTableOfContents = blocksToToc;

export function getHeadingDepth(block: NotionBlock): number | undefined {
  const match = /^heading_([1-3])$/.exec(block.type);
  return match ? Number(match[1]) : undefined;
}

export function getBlockText(block: NotionBlock): string {
  return richTextToPlainText(blockRichText(block));
}

export function blocksToStructuredData(
  blocks: readonly NotionBlock[]
): NotionStructuredData {
  const headings: NotionStructuredData["headings"] = [];
  const contents: NotionStructuredData["contents"] = [];
  let heading: string | undefined;
  for (const block of flattenBlocks(blocks)) {
    const text = getBlockText(block);
    if (!text) {
      continue;
    }
    if (getHeadingDepth(block)) {
      heading = block.id;
      headings.push({ content: text, id: block.id });
    } else {
      contents.push({ content: text, heading });
    }
  }
  return { contents, headings };
}

export function renderNotionBlocksToHtml(
  blocks: readonly NotionBlock[]
): string {
  return blocks.map(renderBlock).join("");
}

export type NotionBlockType = string;
export type NotionBlockOfType<Type extends string> = NotionBlock & {
  type: Type;
};
export type NotionAssetBlock = NotionBlock;

export interface NotionBlockComponentProps<Type extends string = string> {
  block: NotionBlockOfType<Type>;
  children?: string;
  fileUrl?: string;
}

export type NotionComponents = Partial<
  Record<NotionBlockType, (props: NotionBlockComponentProps) => string>
>;

export interface NotionRendererProps {
  blocks: readonly NotionBlock[];
  components?: NotionComponents;
  getFileUrl?: (block: NotionAssetBlock) => string | undefined;
}

export interface NotionRichTextProps {
  richText: readonly NotionRichText[];
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-notion-renderer",
  template: `<div class="ngxdocs-notion" [innerHTML]="html()"></div>`,
})
export class NotionRenderer {
  readonly blocks = input.required<readonly NotionBlock[]>();
  readonly html = computed(() => renderNotionBlocksToHtml(this.blocks()));
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-notion-rich-text",
  template: `<span [innerHTML]="html()"></span>`,
})
export class NotionRichTextComponent {
  readonly richText = input.required<readonly NotionRichText[]>();
  readonly html = computed(() => renderRichText(this.richText()));
}

export const NotionRichText = NotionRichTextComponent;

export function getNotionFileUrl(block: NotionAssetBlock): string | undefined {
  const value = block[block.type] as Record<string, unknown> | undefined;
  if (!value) {
    return;
  }
  if (typeof value["url"] === "string") {
    return value["url"];
  }
  for (const kind of ["file", "external"] as const) {
    const asset = value[kind] as { url?: unknown } | undefined;
    if (typeof asset?.url === "string") {
      return asset.url;
    }
  }
  const icon = value["icon"] as
    | { type?: string; file?: { url?: string }; external?: { url?: string } }
    | undefined;
  return icon?.file?.url ?? icon?.external?.url;
}

export interface NotionFileUrlResolverOptions {
  pageId: string;
  path?: string;
}

export function createNotionFileUrlResolver({
  pageId,
  path = "/api/notion/file",
}: NotionFileUrlResolverOptions): (
  block: NotionAssetBlock
) => string | undefined {
  const base = normalizeProxyPath(path);
  return (block) => {
    const direct = getNotionFileUrl(block);
    if (!direct || !isInternalAsset(block, direct)) {
      return direct;
    }
    return `${base}?${new URLSearchParams({ block: block.id, page: pageId })}`;
  };
}

export function createNotionFileHandler(
  integration: NotionIntegration
): (request: Request) => Promise<Response> {
  return async (request) => {
    const params = new URL(request.url).searchParams;
    const pageId = params.get("page");
    const blockId = params.get("block");
    if (!pageId || !blockId || !isNotionId(pageId) || !isNotionId(blockId)) {
      return new Response("Invalid Notion file request", { status: 400 });
    }
    const retrieveBlock = integration.client.blocks.retrieve;
    const retrievePage = integration.client.pages?.retrieve;
    if (!retrieveBlock || !retrievePage) {
      return new Response("Notion file not found", { status: 404 });
    }
    const block = await retrieveBlock({ block_id: blockId });
    const parent = block["parent"] as
      | { type?: string; page_id?: string }
      | undefined;
    if (
      parent?.type !== "page_id" ||
      !parent.page_id ||
      !sameNotionId(parent.page_id, pageId)
    ) {
      return new Response("Notion file not found", { status: 404 });
    }
    const page = await retrievePage({ page_id: pageId });
    const pageParent = page["parent"] as
      | { type?: string; data_source_id?: string }
      | undefined;
    if (
      pageParent?.type !== "data_source_id" ||
      !pageParent.data_source_id ||
      !sameNotionId(pageParent.data_source_id, integration.dataSourceId)
    ) {
      return new Response("Notion file not found", { status: 404 });
    }
    const url = getNotionFileUrl(block);
    if (!url || !/^https?:\/\//.test(url)) {
      return new Response("Notion file not found", { status: 404 });
    }
    return new Response(null, {
      headers: { "Cache-Control": "private, no-store", Location: url },
      status: 302,
    });
  };
}

async function queryAllPages(
  client: NotionClientLike,
  dataSourceId: string,
  query: NotionQuery = {}
): Promise<NotionPage[]> {
  const pages: NotionPage[] = [];
  let cursor: string | undefined;
  do {
    const response = await client.dataSources.query({
      page_size: 100,
      result_type: "page",
      ...query,
      data_source_id: dataSourceId,
      start_cursor: cursor,
    });
    if (response.request_status?.type === "incomplete") {
      throw new Error(
        "[@ngxdocs/notion] The data source query reached Notion's result limit. Narrow the query filter so every page can be loaded."
      );
    }
    pages.push(...response.results.filter((page) => page["in_trash"] !== true));
    cursor =
      response.has_more && response.next_cursor
        ? response.next_cursor
        : undefined;
  } while (cursor);
  return pages;
}

async function fetchChildren(
  client: NotionClientLike,
  blockId: string
): Promise<NotionBlock[]> {
  const result: NotionBlock[] = [];
  let cursor: string | undefined;
  do {
    const response = await client.blocks.children.list({
      block_id: blockId,
      page_size: 100,
      start_cursor: cursor,
    });
    for (const block of response.results) {
      if (block.has_children) {
        block.children = await fetchChildren(client, block.id);
      }
      result.push(block);
    }
    cursor =
      response.has_more && response.next_cursor
        ? response.next_cursor
        : undefined;
  } while (cursor);
  return result;
}

async function mapConcurrent<T, R>(
  values: readonly T[],
  limit: number,
  task: (value: T) => Promise<R>
): Promise<R[]> {
  const output: R[] = [];
  output.length = values.length;
  let next = 0;
  const workers = Array.from(
    { length: Math.min(limit, values.length) },
    async () => {
      while (next < values.length) {
        const index = next++;
        output[index] = await task(values[index]);
      }
    }
  );
  await Promise.all(workers);
  return output;
}

function readProperty(page: NotionPage, name: string): string {
  const property = page.properties?.[name] as
    | Record<string, unknown>
    | undefined;
  if (!property) {
    return "";
  }
  for (const key of ["title", "rich_text"]) {
    if (Array.isArray(property[key])) {
      return richTextToPlainText(property[key] as NotionRichText[]);
    }
  }
  if (typeof property["url"] === "string") {
    return property["url"];
  }
  if (
    typeof property["select"] === "object" &&
    property["select"] &&
    "name" in property["select"]!
  ) {
    return String((property["select"] as { name?: unknown }).name ?? "");
  }
  return "";
}

function blockRichText(block: NotionBlock): NotionRichText[] {
  const value = block[block.type];
  return typeof value === "object" &&
    value &&
    Array.isArray((value as { rich_text?: unknown }).rich_text)
    ? (value as { rich_text: NotionRichText[] }).rich_text
    : [];
}

function* flattenBlocks(
  blocks: readonly NotionBlock[]
): Generator<NotionBlock> {
  for (const block of blocks) {
    yield block;
    if (block.children) {
      yield* flattenBlocks(block.children);
    }
  }
}

function renderBlock(block: NotionBlock): string {
  const text = renderRichText(blockRichText(block));
  const children = block.children
    ? renderNotionBlocksToHtml(block.children)
    : "";
  const heading = /^heading_([1-3])$/.exec(block.type);
  if (heading) {
    return `<h${heading[1]} id="${slugify(text)}">${text}</h${heading[1]}>${children}`;
  }
  if (block.type === "bulleted_list_item") {
    return `<ul><li>${text}${children}</li></ul>`;
  }
  if (block.type === "numbered_list_item") {
    return `<ol><li>${text}${children}</li></ol>`;
  }
  if (block.type === "quote") {
    return `<blockquote>${text}${children}</blockquote>`;
  }
  if (block.type === "code") {
    return `<pre><code>${text}</code></pre>${children}`;
  }
  if (block.type === "divider") {
    return "<hr>";
  }
  const fileUrl = getNotionFileUrl(block);
  if (block.type === "image" && fileUrl) {
    return `<img src="${escapeHtml(fileUrl)}" alt="">`;
  }
  if (block.type === "video" && fileUrl) {
    return `<video controls src="${escapeHtml(fileUrl)}"></video>`;
  }
  if (block.type === "audio" && fileUrl) {
    return `<audio controls src="${escapeHtml(fileUrl)}"></audio>`;
  }
  if (block.type === "pdf" && fileUrl) {
    return `<iframe src="${escapeHtml(fileUrl)}" title="Notion PDF"></iframe>`;
  }
  if ((block.type === "file" || block.type === "bookmark") && fileUrl) {
    return `<a href="${escapeHtml(fileUrl)}">${text || escapeHtml(fileUrl)}</a>`;
  }
  return `<p>${text}</p>${children}`;
}

function renderRichText(value: readonly NotionRichText[]): string {
  return value
    .map((item) => {
      let text = escapeHtml(item.plain_text ?? item.text?.content ?? "");
      if (item.annotations?.code) {
        text = `<code>${text}</code>`;
      }
      if (item.annotations?.bold) {
        text = `<strong>${text}</strong>`;
      }
      if (item.annotations?.italic) {
        text = `<em>${text}</em>`;
      }
      if (item.annotations?.strikethrough) {
        text = `<s>${text}</s>`;
      }
      if (item.annotations?.underline) {
        text = `<u>${text}</u>`;
      }
      const href = item.href ?? item.text?.link?.url;
      return href ? `<a href="${escapeHtml(href)}">${text}</a>` : text;
    })
    .join("");
}

function normalizeProxyPath(value: string): string {
  const path = value.startsWith("/") ? value : `/${value}`;
  if (/[?#]/.test(path)) {
    throw new Error(
      "[@ngxdocs/notion] file path cannot include a query or hash"
    );
  }
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

function isInternalAsset(block: NotionAssetBlock, url: string): boolean {
  const value = block[block.type] as { type?: string } | undefined;
  if (value?.type === "file") {
    return true;
  }
  try {
    const parsed = new URL(url);
    return (
      parsed.searchParams.has("X-Amz-Signature") ||
      parsed.searchParams.has("X-Amz-Algorithm") ||
      parsed.hostname.endsWith(".notion-static.com")
    );
  } catch {
    return false;
  }
}

function isNotionId(value: string): boolean {
  return /^(?:[0-9a-f]{32}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(
    value
  );
}

function sameNotionId(left: string, right: string): boolean {
  return (
    left.replaceAll("-", "").toLowerCase() ===
    right.replaceAll("-", "").toLowerCase()
  );
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replaceAll(/[^\p{L}\p{N}]+/gu, "-")
    .replaceAll(/^-|-$/g, "");
}

function normalizeSlug(value: string): string {
  const parts = value
    .split("/")
    .map((part) => slugify(part))
    .filter(Boolean);
  if (parts.some((part) => part === "." || part === "..")) {
    throw new Error(`[@ngxdocs/notion] Unsafe slug: ${value}`);
  }
  return parts.join("/");
}

function resolveVirtualPath(
  baseDir: string | undefined,
  generatedPath: string
): string {
  const normalized = generatedPath.replaceAll("\\", "/").replace(/^\/+/, "");
  if (!normalized || normalized.split("/").some((part) => part === "..")) {
    throw new Error(`[@ngxdocs/notion] Invalid virtual path: ${generatedPath}`);
  }
  return baseDir
    ? `${baseDir.replaceAll("\\", "/").replace(/\/$/, "")}/${normalized}`
    : normalized;
}

function readPageIcon(page: NotionPage): string | undefined {
  const icon = page["icon"] as { type?: string; emoji?: string } | undefined;
  return icon?.type === "emoji" ? icon.emoji : undefined;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll(/&/g, "&amp;")
    .replaceAll(/</g, "&lt;")
    .replaceAll(/>/g, "&gt;")
    .replaceAll(/"/g, "&quot;");
}
