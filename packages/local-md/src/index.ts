import frontMatter from "front-matter";
import { Marked } from "marked";
import { ChangeDetectionStrategy, Component, Type, input } from "@angular/core";
import {
  createLocalContentDevServer,
  createLocalSource,
  type ContentIntegration,
  type LocalContentDevServer,
  type LocalSource,
  type ParsedFile,
  type SourceFile,
} from "@ngxdocs/local-content";
import {
  createSource,
  type DocsContentFile,
  type DocsFrontmatter,
  type DocsSource,
  type DocsTocItem,
} from "ngxdocs-core";
import {
  MdxRuntime,
  compileMdxRuntime,
  createMarkdownPreset,
  type CompileMdxRuntimeOptions,
  type MarkdownPresetOptions,
  type MdxRuntimeDocument,
} from "ngxdocs-mdx";

export const defaultMarkdownInclude = ["**/*.{md,mdx,json}"] as const;

export interface MarkdownCompileResult<TFrontmatter extends DocsFrontmatter = DocsFrontmatter> {
  readonly source: string;
  readonly html: string;
  readonly frontmatter: TFrontmatter;
  readonly toc: readonly DocsTocItem[];
}

export interface LocalMarkdownPage<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
> extends DocsContentFile<TFrontmatter> {
  readonly raw: string;
  readonly html: string;
  readonly toc: readonly DocsTocItem[];
  readonly load: () => Promise<MarkdownCompileResult<TFrontmatter>>;
}

export interface LocalMarkdownOptions<TFrontmatter extends DocsFrontmatter = DocsFrontmatter> {
  dir: string;
  include?: readonly string[];
  basePath?: string;
  markdown?: MarkdownPresetOptions;
  validateFrontmatter?: (value: unknown, file: string) => TFrontmatter;
  validateMeta?: (value: unknown, file: string) => DocsFrontmatter;
  onError?: (error: unknown, file: string) => void;
}

export interface LocalMarkdown<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
> extends LocalSource<LocalMarkdownPage<TFrontmatter>, DocsFrontmatter> {
  staticDocsSource(): Promise<DocsSource>;
}

export interface ExecutableMdxResult<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
> extends MarkdownCompileResult<TFrontmatter> {
  readonly runtime: MdxRuntimeDocument;
}

export interface MarkdownRendererResult<ModuleExports = Record<string, unknown>> {
  exports: ModuleExports;
  toc: readonly DocsTocItem[];
  body: MdxRuntimeDocument;
}

export interface MarkdownRenderer<ModuleExports = Record<string, unknown>> {
  structuredData: {
    headings: Array<{ id: string; content: string }>;
    contents: Array<{ heading?: string; content: string }>;
  };
  render(
    components?: Readonly<Record<string, Type<unknown>>>,
    context?: Record<string, unknown>,
  ): Promise<MarkdownRendererResult<ModuleExports>>;
  renderSync(
    components?: Readonly<Record<string, Type<unknown>>>,
    context?: Record<string, unknown>,
  ): MarkdownRendererResult<ModuleExports>;
  serialize(): MdxRuntimeDocument;
}

export type MarkdownRendererSerializedOptions = MdxRuntimeDocument;
export type MarkdownRendererASTOptions = { document: MdxRuntimeDocument };
export type MarkdownRendererJSOptions = { document: MdxRuntimeDocument };

export function rendererFromSerialized<ModuleExports = Record<string, unknown>>(
  document: MdxRuntimeDocument,
): MarkdownRenderer<ModuleExports> {
  const toc: DocsTocItem[] = [];
  const structuredData = { headings: [], contents: [] };
  const renderSync = (): MarkdownRendererResult<ModuleExports> => ({
    exports: document.exports as ModuleExports,
    toc,
    body: document,
  });
  return {
    structuredData,
    renderSync,
    async render() {
      return renderSync();
    },
    serialize() {
      return document;
    },
  };
}

export interface RawPage<TFrontmatter extends DocsFrontmatter = DocsFrontmatter> {
  path: string;
  absolutePath: string;
  content: string;
  frontmatter: TFrontmatter;
}

export async function compileExecutableMdx<TFrontmatter extends DocsFrontmatter = DocsFrontmatter>(
  source: string,
  options: Pick<LocalMarkdownOptions<TFrontmatter>, "markdown" | "validateFrontmatter"> & {
    file?: string;
    runtime?: CompileMdxRuntimeOptions;
  } = {},
): Promise<ExecutableMdxResult<TFrontmatter>> {
  const compiled = compileMarkdown(source, options);
  return {
    ...compiled,
    runtime: await compileMdxRuntime(compiled.source, {
      markdown: options.markdown,
      ...options.runtime,
    }),
  };
}

@Component({
  selector: "ngxdocs-local-md-renderer",
  imports: [MdxRuntime],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ngxdocs-mdx-runtime [document]="document()" [components]="components()" />`,
})
export class LocalMdxRenderer {
  readonly document = input.required<MdxRuntimeDocument>();
  readonly components = input<Readonly<Record<string, Type<unknown>>>>({});
}

export interface LocalMarkdownDevServerOptions<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
> extends LocalMarkdownOptions<TFrontmatter> {
  port?: number;
  host?: string;
}

export interface RunningLocalMarkdown<TFrontmatter extends DocsFrontmatter = DocsFrontmatter> {
  readonly source: LocalMarkdown<TFrontmatter>;
  readonly server: LocalContentDevServer;
  close(): Promise<void>;
}

export async function startLocalMarkdownDevServer<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
>(
  options: LocalMarkdownDevServerOptions<TFrontmatter>,
): Promise<RunningLocalMarkdown<TFrontmatter>> {
  const source = localMd(options);
  const server = await createLocalContentDevServer(source, {
    port: options.port,
    host: options.host,
  });
  return { source, server, close: () => server.close() };
}

export function compileMarkdown<TFrontmatter extends DocsFrontmatter = DocsFrontmatter>(
  source: string,
  options: Pick<LocalMarkdownOptions<TFrontmatter>, "markdown" | "validateFrontmatter"> & {
    file?: string;
  } = {},
): MarkdownCompileResult<TFrontmatter> {
  const parsed = frontMatter<Record<string, unknown>>(source);
  const file = options.file ?? "content.md";
  const frontmatter = options.validateFrontmatter
    ? options.validateFrontmatter(parsed.attributes, file)
    : validateDocsFrontmatter<TFrontmatter>(parsed.attributes, file);
  const toc = createMarkdownToc(parsed.body);
  const renderer = new Marked(...createMarkdownPreset(options.markdown));
  const rendered = renderer.parse(parsed.body, { async: false });
  if (typeof rendered !== "string") {
    throw new TypeError("The configured Markdown extensions require asynchronous rendering.");
  }
  return { source: parsed.body, html: rendered, frontmatter, toc };
}

export function markdownIntegration<TFrontmatter extends DocsFrontmatter = DocsFrontmatter>(
  options: Omit<LocalMarkdownOptions<TFrontmatter>, "dir">,
): ContentIntegration<LocalMarkdownPage<TFrontmatter>, DocsFrontmatter> {
  return {
    include: options.include ?? defaultMarkdownInclude,
    async parse(file): Promise<ParsedFile<LocalMarkdownPage<TFrontmatter>, DocsFrontmatter>> {
      if (file.path.endsWith(".json")) {
        const raw = JSON.parse(await file.read()) as unknown;
        const data = options.validateMeta
          ? options.validateMeta(raw, file.absolutePath)
          : validateDocsFrontmatter(raw, file.absolutePath);
        return { type: "meta", data };
      }
      return { type: "page", data: await createMarkdownPage(file, options) };
    },
  };
}

export function localMd<TFrontmatter extends DocsFrontmatter = DocsFrontmatter>(
  options: LocalMarkdownOptions<TFrontmatter>,
): LocalMarkdown<TFrontmatter> {
  const source = createLocalSource({
    dir: options.dir,
    include: options.include,
    integration: markdownIntegration(options),
    onError: options.onError,
  });
  return Object.assign(source, {
    async staticDocsSource(): Promise<DocsSource> {
      const result = await source.staticSource();
      const pages = result.files
        .filter(
          (file): file is typeof file & { data: LocalMarkdownPage<TFrontmatter> } =>
            file.type === "page",
        )
        .map((file) => file.data);
      return createSource(pages, { basePath: options.basePath });
    },
  });
}

export function validateDocsFrontmatter<T extends DocsFrontmatter = DocsFrontmatter>(
  value: unknown,
  file = "content.md",
): T {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError(`Frontmatter in ${file} must be an object.`);
  }
  const result = value as DocsFrontmatter;
  for (const key of ["title", "description", "section", "icon", "badge"] as const) {
    if (result[key] !== undefined && typeof result[key] !== "string") {
      throw new TypeError(`Frontmatter \`${key}\` in ${file} must be a string.`);
    }
  }
  for (const key of ["order", "sectionOrder"] as const) {
    if (result[key] !== undefined && typeof result[key] !== "number") {
      throw new TypeError(`Frontmatter \`${key}\` in ${file} must be a number.`);
    }
  }
  return result as T;
}

export function createMarkdownToc(source: string): DocsTocItem[] {
  const items: DocsTocItem[] = [];
  const used = new Map<string, number>();
  let fenced = false;
  for (const line of source.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    const match = /^(#{2,6})\s+(.+?)\s*#*$/.exec(line);
    if (!match) continue;
    const text = match[2].replace(/[*_`[\]]/g, "").trim();
    const base = slugify(text);
    const count = used.get(base) ?? 0;
    used.set(base, count + 1);
    items.push({ id: count === 0 ? base : `${base}-${count}`, level: match[1].length, text });
  }
  return items;
}

async function createMarkdownPage<TFrontmatter extends DocsFrontmatter>(
  file: SourceFile,
  options: Omit<LocalMarkdownOptions<TFrontmatter>, "dir">,
): Promise<LocalMarkdownPage<TFrontmatter>> {
  const raw = await file.read();
  const compiled = compileMarkdown(raw, {
    file: file.absolutePath,
    markdown: options.markdown,
    validateFrontmatter: options.validateFrontmatter,
  });
  const filename = file.path;
  const fallbackTitle = fileNameWithoutExtension(filename);
  return {
    filename,
    slug:
      typeof compiled.frontmatter["slug"] === "string" ? compiled.frontmatter["slug"] : undefined,
    content: compiled.source,
    attributes: {
      ...compiled.frontmatter,
      title: compiled.frontmatter.title ?? fallbackTitle,
    } as TFrontmatter,
    raw,
    html: compiled.html,
    toc: compiled.toc,
    load: async () => compiled,
  };
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

export function isMarkdownFile(file: string): boolean {
  return /\.mdx?$/i.test(file);
}

function fileNameWithoutExtension(file: string): string {
  const parts = file.replaceAll("\\", "/").split("/");
  const name = parts[parts.length - 1] ?? file;
  return name.replace(/\.[^.]+$/, "");
}
