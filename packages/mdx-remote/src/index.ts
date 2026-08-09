import type { Type } from "@angular/core";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from "@angular/core";
import { DomSanitizer, type SafeHtml } from "@angular/platform-browser";
import { compileMarkdown } from "@ngxdocs/local-md";
import type {
  LocalMarkdownOptions,
  MarkdownCompileResult,
} from "@ngxdocs/local-md";
import type { DocsFrontmatter } from "ngxdocs-core";
import { MdxRuntime, compileMdxRuntime } from "ngxdocs-mdx";
import type { CompileMdxRuntimeOptions, MdxRuntimeDocument } from "ngxdocs-mdx";

export type ResolvePlugins<T = unknown> =
  | readonly T[]
  | ((plugins: T[]) => T[]);

export function pluginOption<T>(
  defaults: (plugins: T[]) => (T | false | null | undefined)[],
  options: ResolvePlugins<T> = []
): T[] {
  const plugins = defaults(Array.isArray(options) ? [...options] : []).filter(
    Boolean
  ) as T[];
  return typeof options === "function" ? options(plugins) : plugins;
}

export function parseFrontmatter(content: string): {
  frontmatter: DocsFrontmatter;
  content: string;
} {
  const compiled = compileMarkdown(content);
  return { content: compiled.source, frontmatter: compiled.frontmatter };
}

export type MdxContent = (props?: {
  components?: Readonly<Record<string, unknown>>;
}) => unknown;

export interface ExecuteMdxOptions {
  scope?: Record<string, unknown>;
  baseUrl?: string | URL;
  jsxRuntime?: unknown;
}

export async function executeMdx(
  compiled: string,
  scopeOrOptions: Record<string, unknown> | ExecuteMdxOptions = {},
  legacyBaseUrl?: string | URL
): Promise<{ default: MdxContent; toc?: unknown[] }> {
  const options = normalizeExecutionOptions(scopeOrOptions, legacyBaseUrl);
  const fullScope = executionScope(options);
  const AsyncFunction = Object.getPrototypeOf(async () => {})
    .constructor as new (
    ...args: string[]
  ) => (...values: unknown[]) => Promise<unknown>;
  const hydrate = new AsyncFunction(...Object.keys(fullScope), compiled);
  return (await hydrate(...Object.values(fullScope))) as {
    default: MdxContent;
    toc?: unknown[];
  };
}

export function executeMdxSync(
  compiled: string,
  options: ExecuteMdxOptions = {}
): { default: MdxContent; toc?: unknown[] } {
  const fullScope = executionScope(options);
  const hydrate = new Function(...Object.keys(fullScope), compiled);
  return hydrate(...Object.values(fullScope)) as {
    default: MdxContent;
    toc?: unknown[];
  };
}

export interface CompileMdxOptions<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
> {
  source: string;
  filePath?: string;
  components?: Readonly<Record<string, unknown>>;
  scope?: Record<string, unknown>;
  skipRender?: boolean;
  markdown?: LocalMarkdownOptions<TFrontmatter>["markdown"];
  validateFrontmatter?: LocalMarkdownOptions<TFrontmatter>["validateFrontmatter"];
}

export type CompileMDXOptions<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
> = CompileMdxOptions<TFrontmatter>;

export interface FumadocsPresetOptions {
  preset?: "fumadocs";
  remarkPlugins?: ResolvePlugins;
  rehypePlugins?: ResolvePlugins;
  imageDir?: string;
  remarkHeadingOptions?: unknown | false;
  rehypeCodeOptions?: unknown | false;
  rehypeTocOptions?: unknown | false;
  remarkCodeTabOptions?: unknown | false;
  remarkNpmOptions?: unknown | false;
  remarkImageOptions?: unknown | false;
}

export type CompilerOptions =
  | FumadocsPresetOptions
  | { preset: "minimal"; [key: string]: unknown };
export type MDXOptions = CompilerOptions;

export interface CompileMdxResult<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
> extends MarkdownCompileResult<TFrontmatter> {
  readonly compiled: string;
  readonly filePath?: string;
  readonly body: MdxContent;
  readonly vfile: RemoteMdxVFile<TFrontmatter>;
  readonly exports: { default: MdxContent; toc: readonly unknown[] } | null;
}

export interface RemoteMdxVFile<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
> {
  value: string;
  path?: string;
  data: {
    frontmatter: TFrontmatter;
    toc: readonly unknown[];
  };
  toString(): string;
}

export type CompileMDXResult<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
> = CompileMdxResult<TFrontmatter>;

export interface CompileRemoteMdxRuntimeOptions<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
> extends CompileMdxOptions<TFrontmatter> {
  runtime?: Omit<CompileMdxRuntimeOptions, "markdown">;
}

export interface CompileRemoteMdxRuntimeResult<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
> extends CompileMdxResult<TFrontmatter> {
  readonly runtime: MdxRuntimeDocument;
}

export interface RemoteMdxFetchOptions<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
> extends Omit<CompileMdxOptions<TFrontmatter>, "source"> {
  fetch?: typeof globalThis.fetch;
  headers?: HeadersInit;
  cache?: RemoteMdxCache;
  ttlMs?: number;
  signal?: AbortSignal;
}

export interface RemoteMdxCacheEntry {
  readonly result: CompileMdxResult;
  readonly etag?: string;
  readonly expiresAt: number;
}

export class RemoteMdxCache {
  private readonly entries = new Map<string, RemoteMdxCacheEntry>();

  constructor(private readonly maxEntries = 100) {}

  get(key: string): RemoteMdxCacheEntry | undefined {
    const entry = this.entries.get(key);
    if (!entry) {
      return undefined;
    }
    this.entries.delete(key);
    this.entries.set(key, entry);
    return entry;
  }

  set(key: string, value: RemoteMdxCacheEntry): void {
    this.entries.delete(key);
    this.entries.set(key, value);
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value as string | undefined;
      if (!oldest) {
        break;
      }
      this.entries.delete(oldest);
    }
  }

  invalidate(key?: string): void {
    if (key) {
      this.entries.delete(key);
    } else {
      this.entries.clear();
    }
  }
}

export function createCompiler<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
>(defaults: Omit<CompileMdxOptions<TFrontmatter>, "source"> = {}) {
  return {
    compile(
      options: CompileMdxOptions<TFrontmatter>
    ): CompileMdxResult<TFrontmatter> {
      return compileMDX({ ...defaults, ...options });
    },
    async compileFile(
      from: string | { value: string | Uint8Array; path?: string }
    ): Promise<RemoteMdxVFile<TFrontmatter>> {
      const source = typeof from === "string" ? from : String(from.value);
      return compileMDX({
        ...defaults,
        filePath:
          typeof from === "string"
            ? defaults.filePath
            : (from.path ?? defaults.filePath),
        source,
      }).vfile;
    },
    render(
      compiled: string,
      scope?: Record<string, unknown>,
      filePath?: string
    ): Promise<{ default: MdxContent; toc?: unknown[] }> {
      return executeMdx(compiled, { baseUrl: filePath, scope });
    },
  };
}

function normalizeExecutionOptions(
  value: Record<string, unknown> | ExecuteMdxOptions,
  baseUrl?: string | URL
): ExecuteMdxOptions {
  if (baseUrl !== undefined) {
    return { baseUrl, scope: value as Record<string, unknown> };
  }
  if ("scope" in value || "baseUrl" in value || "jsxRuntime" in value) {
    return value as ExecuteMdxOptions;
  }
  return { scope: value as Record<string, unknown> };
}

function executionScope(options: ExecuteMdxOptions): Record<string, unknown> {
  const { opts: scopeOptions, ...scope } = options.scope ?? {};
  return {
    opts: {
      ...(scopeOptions as object),
      ...(options.jsxRuntime as object),
      baseUrl: options.baseUrl,
    },
    ...scope,
  };
}

export function compileMDX<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
>(options: CompileMdxOptions<TFrontmatter>): CompileMdxResult<TFrontmatter> {
  const result = compileMarkdown<TFrontmatter>(options.source, {
    file: options.filePath,
    markdown: options.markdown,
    validateFrontmatter: options.validateFrontmatter,
  });
  const compiled = `return { default: () => ${JSON.stringify(result.html)}, toc: ${JSON.stringify(result.toc)} };`;
  const exports = options.skipRender
    ? null
    : {
        default: (() => result.html) as MdxContent,
        toc: result.toc,
      };
  const vfile: RemoteMdxVFile<TFrontmatter> = {
    data: { frontmatter: result.frontmatter, toc: result.toc },
    path: options.filePath,
    toString: () => compiled,
    value: compiled,
  };
  return {
    ...result,
    body: (props) => {
      if (!exports) {
        throw new Error(
          "Body cannot be rendered when `skipRender` is set to true"
        );
      }
      return exports.default({
        components: { ...options.components, ...props?.components },
      });
    },
    compiled,
    exports,
    filePath: options.filePath,
    vfile,
  };
}

export async function compileRemoteMdxRuntime<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
>(
  options: CompileRemoteMdxRuntimeOptions<TFrontmatter>
): Promise<CompileRemoteMdxRuntimeResult<TFrontmatter>> {
  const compiled = compileMDX(options);
  return {
    ...compiled,
    runtime: await compileMdxRuntime(compiled.source, {
      markdown: options.markdown,
      ...options.runtime,
    }),
  };
}

export async function fetchRemoteMdxRuntime<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
>(
  url: string | URL,
  options: RemoteMdxFetchOptions<TFrontmatter> & {
    runtime?: Omit<CompileMdxRuntimeOptions, "markdown">;
  } = {}
): Promise<CompileRemoteMdxRuntimeResult<TFrontmatter>> {
  const result = await fetchRemoteMdx(url, options);
  return {
    ...result,
    runtime: await compileMdxRuntime(result.source, {
      markdown: options.markdown,
      ...options.runtime,
    }),
  };
}

export async function fetchRemoteMdx<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
>(
  url: string | URL,
  options: RemoteMdxFetchOptions<TFrontmatter> = {}
): Promise<CompileMdxResult<TFrontmatter>> {
  const key = String(url);
  const now = Date.now();
  const { cache } = options;
  const cached = cache?.get(key);
  if (cached && cached.expiresAt > now) {
    return cached.result as CompileMdxResult<TFrontmatter>;
  }

  const headers = new Headers(options.headers);
  if (cached?.etag) {
    headers.set("If-None-Match", cached.etag);
  }
  const fetcher = options.fetch ?? globalThis.fetch;
  const response = await fetcher(url, { headers, signal: options.signal });
  if (response.status === 304 && cached) {
    cache?.set(key, {
      ...cached,
      expiresAt: now + (options.ttlMs ?? 60_000),
    });
    return cached.result as CompileMdxResult<TFrontmatter>;
  }
  if (!response.ok) {
    throw new Error(
      `Unable to load remote MDX from ${key}: ${response.status} ${response.statusText}`
    );
  }
  const result = compileMDX<TFrontmatter>({
    filePath: options.filePath ?? key,
    markdown: options.markdown,
    source: await response.text(),
    validateFrontmatter: options.validateFrontmatter,
  });
  cache?.set(key, {
    etag: response.headers.get("etag") ?? undefined,
    expiresAt: now + (options.ttlMs ?? 60_000),
    result,
  });
  return result;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-remote-mdx" },
  selector: "ngxdocs-remote-mdx",
  template: `<article data-remote-mdx [innerHTML]="safeHtml()"></article>`,
})
export class RemoteMdx {
  private readonly sanitizer = inject(DomSanitizer);
  readonly document = input<CompileMdxResult | null>(null);
  readonly html = input<string | null>(null);
  readonly safeHtml = computed<SafeHtml>(() =>
    this.sanitizer.bypassSecurityTrustHtml(
      this.document()?.html ?? this.html() ?? ""
    )
  );
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MdxRuntime],
  selector: "ngxdocs-remote-mdx-runtime",
  template: `<ngxdocs-mdx-runtime
    [document]="document()"
    [components]="components()"
  />`,
})
export class RemoteMdxRuntime {
  readonly document = input.required<MdxRuntimeDocument>();
  readonly components = input<Readonly<Record<string, Type<unknown>>>>({});
}
