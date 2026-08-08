import { Marked, type MarkedExtension } from "marked";
import { createMarkdownPreset } from "ngxdocs-mdx";

export type BuildEnvironment = "bundler" | "runtime";
export type SatteriFeature = "gfm" | "directive" | "math" | "mermaid";

export interface SatteriTransformContext {
  environment: BuildEnvironment;
  dependencies: Set<string>;
  data: Record<string, unknown>;
}

export interface SatteriTransform {
  name: string;
  phase?: "pre" | "post";
  transform(value: string, context: SatteriTransformContext): string | Promise<string>;
}

export function defineSatteriTransform(
  name: string,
  transform: SatteriTransform["transform"] = (value) => value,
  phase: SatteriTransform["phase"] = "pre",
): SatteriTransform {
  return { name, phase, transform };
}

export interface SatteriPresetOptions {
  preset?: "ngxdocs" | "minimal";
  features?: Partial<Record<SatteriFeature, boolean>>;
  transforms?: ReadonlyArray<SatteriTransform>;
  extensions?: ReadonlyArray<MarkedExtension>;
  valueToExport?: ReadonlyArray<string>;
  admonitions?: boolean;
  tabs?: boolean;
  steps?: boolean;
}

export interface ResolvedSatteriPreset {
  environment: BuildEnvironment;
  features: Record<SatteriFeature, boolean>;
  transforms: ReadonlyArray<SatteriTransform>;
  extensions: ReadonlyArray<MarkedExtension>;
  outputFormat: "program" | "function-body";
  valueToExport: ReadonlyArray<string>;
}

const defaultTransforms: ReadonlyArray<SatteriTransform> = [
  {
    name: "admonition-title",
    transform: (markdown) =>
      markdown.replace(
        /^:::(tip|info|note|warning|caution)[ \t]+([^\n]+)$/gm,
        (_match, kind: string, title: string) => `:::${kind}\n**${title.trim()}**`,
      ),
  },
  {
    name: "heading-anchors",
    phase: "post",
    transform: (html) => addHeadingAnchors(html),
  },
  {
    name: "mermaid",
    phase: "post",
    transform: (html, context) =>
      context.data["features"] && (context.data["features"] as Record<string, boolean>)["mermaid"]
        ? html.replace(
            /<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g,
            '<div class="ngxdocs-mermaid" data-mermaid>$1</div>',
          )
        : html,
  },
  {
    name: "table-wrapper",
    phase: "post",
    transform: (html) =>
      html
        .replace(/<table>/g, '<div class="ngxdocs-table"><table>')
        .replace(/<\/table>/g, "</table></div>"),
  },
];

export function applySatteriPreset(options: SatteriPresetOptions = {}) {
  return async (environment: BuildEnvironment = "bundler"): Promise<ResolvedSatteriPreset> => {
    const minimal = options.preset === "minimal";
    return {
      environment,
      outputFormat: environment === "runtime" ? "function-body" : "program",
      features: {
        gfm: !minimal,
        directive: !minimal,
        math: false,
        mermaid: !minimal,
        ...options.features,
      },
      transforms: [...(minimal ? [] : defaultTransforms), ...(options.transforms ?? [])],
      extensions: minimal
        ? [...(options.extensions ?? [])]
        : createMarkdownPreset({
            admonitions: options.admonitions,
            tabs: options.tabs,
            steps: options.steps,
            extensions: options.extensions,
          }),
      valueToExport: options.valueToExport ?? [],
    };
  };
}

export interface CompileSatteriOptions extends SatteriPresetOptions {
  environment?: BuildEnvironment;
  data?: Record<string, unknown>;
}

export interface SatteriCompileResult {
  html: string;
  data: Record<string, unknown>;
  dependencies: string[];
  preset: ResolvedSatteriPreset;
}

export async function compileSatteriMarkdown(
  markdown: string,
  options: CompileSatteriOptions = {},
): Promise<SatteriCompileResult> {
  const preset = await applySatteriPreset(options)(options.environment);
  const dependencies = new Set<string>();
  const data = { ...options.data, features: preset.features };
  const context: SatteriTransformContext = { environment: preset.environment, dependencies, data };
  let value = markdown;
  for (const transform of preset.transforms) {
    if ((transform.phase ?? "pre") === "pre") value = await transform.transform(value, context);
  }
  const parser = new Marked(...preset.extensions);
  value = await parser.parse(value, { async: true });
  for (const transform of preset.transforms) {
    if (transform.phase === "post") value = await transform.transform(value, context);
  }
  return { html: value, data, dependencies: [...dependencies], preset };
}

function addHeadingAnchors(html: string): string {
  const used = new Map<string, number>();
  return html.replace(/<h([1-6])>([\s\S]*?)<\/h\1>/g, (_match, level: string, inner: string) => {
    const base =
      inner
        .replace(/<[^>]+>/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-") || "section";
    const count = used.get(base) ?? 0;
    used.set(base, count + 1);
    const id = count === 0 ? base : `${base}-${count}`;
    return `<h${level} id="${id}">${inner}<a class="heading-anchor" href="#${id}" aria-label="Link to ${id}">#</a></h${level}>`;
  });
}
