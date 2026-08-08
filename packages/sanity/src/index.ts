import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import {
  createSource,
  type DocsContentFile,
  type DocsSource,
  type DocsTocItem,
} from "ngxdocs-core";

export interface SanityPortableTextSpan {
  _type?: "span";
  text?: string;
  marks?: readonly string[];
}

export interface SanityPortableTextBlock {
  _key?: string;
  _type: string;
  style?: string;
  level?: number;
  children?: readonly SanityPortableTextSpan[];
  asset?: { _ref?: string; url?: string };
  alt?: string;
  [key: string]: unknown;
}

export interface SanityDocument {
  _id: string;
  _type?: string;
  title?: string;
  description?: string;
  slug?: string | { current?: string };
  body?: readonly SanityPortableTextBlock[];
  [key: string]: unknown;
}

export interface SanityClientLike {
  fetch<T>(query: string, params?: Record<string, unknown>): Promise<T>;
}

export interface SanitySourceOptions {
  docType: string;
  client?: SanityClientLike;
  sanityFetch?: <T>(options: {
    query: string;
    params?: Record<string, unknown>;
  }) => Promise<T | { data: T }>;
  generatePath?: (document: SanityDocument) => string;
  /** Base directory for virtual source paths. */
  baseDir?: string;
  basePath?: string;
  query?: string;
}

export interface SanityStructuredData {
  headings: Array<{ id: string; content: string }>;
  contents: Array<{ heading?: string; content: string }>;
}

export interface SanityTocItem<Title = unknown> {
  depth: number;
  title: Title;
  url: string;
}

export interface SanityDynamicPageData extends SanityDocument {
  title: string;
  load(): Promise<SanityDynamicPageLoaded>;
  structuredData(): Promise<SanityStructuredData>;
}

export interface SanityDynamicPageLoaded extends SanityDocument {
  _toc: SanityPortableTextBlock[];
  renderToc<Title>(options: {
    render: (body: SanityPortableTextBlock) => Title;
  }): SanityTocItem<Title>[];
}

export interface SanityDynamicFile {
  type: "page";
  data: SanityDynamicPageData;
  slugs: string[];
  path: string;
}

export interface SanitySource {
  files(): Promise<SanityDynamicFile[]>;
  load(): Promise<readonly SanityDocument[]>;
  toDocsSource(): Promise<DocsSource>;
  invalidate(): void;
}

export function createSanitySource(options: SanitySourceOptions): SanitySource {
  const fetcher = createSanityFetcher(options);
  const query = options.query ?? "*[_type == $docType]{..., body[]{..., asset->}}";
  let cached: Promise<readonly SanityDocument[]> | undefined;
  const load = (): Promise<readonly SanityDocument[]> => {
    cached ??= fetcher<SanityDocument[]>(query, { docType: options.docType });
    return cached;
  };
  return {
    async files() {
      const documents = await fetcher<SanityDocument[]>(
        "*[_type == $docType]{ _id, _type, title, slug, description }",
        { docType: options.docType },
      );

      return documents.map((document) => {
        const slugs = readSanitySlug(document).split("/").filter(Boolean);
        let path =
          options.generatePath?.(document) ??
          (slugs.length === 0 ? "index.mdx" : `${slugs.join("/")}.mdx`);
        if (options.baseDir) path = joinVirtualPath(options.baseDir, path);

        return {
          type: "page" as const,
          slugs,
          path,
          data: {
            ...document,
            title: document.title ?? document._id,
            async load() {
              const data = await fetcher<SanityDocument & { _toc?: SanityPortableTextBlock[] }>(
                `*[_type == $docType && _id == $id][0]{
                  ...,
                  "_toc": body[style in ["h1", "h2", "h3", "h4", "h5", "h6"]]
                }`,
                { id: document._id, docType: options.docType },
              );
              const toc = data._toc ?? [];
              return {
                ...data,
                _toc: toc,
                renderToc<Title>(renderOptions: {
                  render: (body: SanityPortableTextBlock) => Title;
                }): SanityTocItem<Title>[] {
                  return renderSanityToc(toc, renderOptions.render);
                },
              };
            },
            async structuredData() {
              const data = await fetcher<{ structuredBody?: SanityStructuredBlock[] } | undefined>(
                `*[_type == $docType && _id == $id][0]{
                  "structuredBody": body[]{
                    ...,
                    _type == "block" => {
                      "heading": select(
                        style == "h1" => "h1",
                        style == "h2" => "h2",
                        style == "h3" => "h3",
                        style == "h4" => "h4",
                        style == "h5" => "h5",
                        style == "h6" => "h6",
                        null
                      ),
                      "content": pt::text(@)
                    }
                  }
                }`,
                { docType: options.docType, id: document._id },
              );
              return getStructuredData(data?.structuredBody ?? []);
            },
          },
        };
      });
    },
    load,
    async toDocsSource() {
      const files: DocsContentFile[] = (await load()).map((document, order) => {
        const slug = options.generatePath?.(document) ?? readSanitySlug(document);
        if (!slug) throw new Error(`Sanity document ${document._id} has no slug`);
        return {
          filename: `${slug}.md`,
          slug,
          content: portableTextToPlainText(document.body ?? []),
          toc: portableTextToToc(document.body ?? []),
          attributes: {
            title: document.title,
            description: document.description,
            order,
            sanityId: document._id,
            structuredData: portableTextToStructuredData(document.body ?? []),
          },
        };
      });
      return createSource(files, { basePath: options.basePath });
    },
    invalidate() {
      cached = undefined;
    },
  };
}

function createSanityFetcher(
  options: SanitySourceOptions,
): <T>(query: string, params?: Record<string, unknown>) => Promise<T> {
  if (options.sanityFetch) {
    return async <T>(query: string, params?: Record<string, unknown>): Promise<T> => {
      const response = await options.sanityFetch!<T>({ query, params });
      return isDataResponse(response) ? response.data : response;
    };
  }
  if (options.client) return options.client.fetch.bind(options.client);
  throw new Error("createSanitySource requires client or sanityFetch");
}

function isDataResponse<T>(value: T | { data: T }): value is { data: T } {
  return Boolean(value && typeof value === "object" && "data" in value);
}

function renderSanityToc<Title>(
  toc: readonly SanityPortableTextBlock[],
  render: (body: SanityPortableTextBlock) => Title,
): SanityTocItem<Title>[] {
  return toc.map((item) => ({
    depth: Number(item.level ?? 0),
    title: render({ ...item, style: undefined }),
    url: `#${item._key}`,
  }));
}

interface SanityStructuredBlock {
  _key?: string;
  content?: string | null;
  heading?: string | null;
}

function getStructuredData(blocks: readonly SanityStructuredBlock[]): SanityStructuredData {
  const output: SanityStructuredData = { headings: [], contents: [] };
  let lastHeading: string | undefined;
  for (const block of blocks) {
    const content = block.content?.trim();
    if (!content) continue;
    if (block.heading && block._key) {
      output.headings.push({ id: block._key, content });
      lastHeading = block._key;
    } else {
      output.contents.push({ heading: lastHeading, content });
    }
  }
  return output;
}

function joinVirtualPath(base: string, path: string): string {
  return `${base.replace(/[\\/]+$/, "")}/${path.replace(/^[\\/]+/, "")}`;
}

export function portableTextToPlainText(blocks: readonly SanityPortableTextBlock[]): string {
  return blocks
    .filter((block) => block._type === "block")
    .map(blockText)
    .filter(Boolean)
    .join("\n\n");
}

export function portableTextToToc(blocks: readonly SanityPortableTextBlock[]): DocsTocItem[] {
  return blocks.flatMap((block): DocsTocItem[] => {
    const match = /^h([1-6])$/.exec(block.style ?? "");
    const text = blockText(block);
    return match && text ? [{ id: slugify(text), level: Number(match[1]), text }] : [];
  });
}

export function portableTextToStructuredData(blocks: readonly SanityPortableTextBlock[]): string {
  return portableTextToPlainText(blocks).replace(/\s+/g, " ").trim();
}

export function renderPortableTextToHtml(blocks: readonly SanityPortableTextBlock[]): string {
  return blocks
    .map((block) => {
      if (block._type === "image") {
        const url = block.asset?.url ?? sanityImageRefToPath(block.asset?._ref);
        return url ? `<img src="${escapeHtml(url)}" alt="${escapeHtml(block.alt ?? "")}">` : "";
      }
      const text = escapeHtml(blockText(block));
      const heading = /^h([1-6])$/.exec(block.style ?? "");
      if (heading) return `<h${heading[1]} id="${slugify(text)}">${text}</h${heading[1]}>`;
      if (block.style === "blockquote") return `<blockquote>${text}</blockquote>`;
      return `<p>${text}</p>`;
    })
    .join("");
}

export function sanityImageRefToPath(reference: string | undefined): string {
  if (!reference) return "";
  const match = /^image-([^-]+)-([^-]+)-(\w+)$/.exec(reference);
  return match ? `${match[1]}-${match[2]}.${match[3]}` : reference;
}

@Component({
  selector: "ngxdocs-sanity-renderer",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="ngxdocs-sanity" [innerHTML]="html()"></div>`,
})
export class SanityRenderer {
  readonly value = input.required<readonly SanityPortableTextBlock[]>();
  readonly html = computed(() => renderPortableTextToHtml(this.value()));
}

function blockText(block: SanityPortableTextBlock): string {
  return (block.children ?? []).map((child) => child.text ?? "").join("");
}

function readSanitySlug(document: SanityDocument): string {
  const value = document.slug;
  return typeof value === "string" ? value : (value?.current ?? "");
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
