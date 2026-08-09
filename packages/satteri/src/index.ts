import { Marked } from "marked";
import type { MarkedExtension } from "marked";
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
  transform(
    value: string,
    context: SatteriTransformContext
  ): string | Promise<string>;
}

export function defineSatteriTransform(
  name: string,
  transform: SatteriTransform["transform"] = (value) => value,
  phase: SatteriTransform["phase"] = "pre"
): SatteriTransform {
  return { name, phase, transform };
}

export interface SatteriPresetOptions {
  preset?: "ngxdocs" | "minimal";
  features?: Partial<Record<SatteriFeature, boolean>>;
  transforms?: readonly SatteriTransform[];
  extensions?: readonly MarkedExtension[];
  valueToExport?: readonly string[];
  admonitions?: boolean;
  tabs?: boolean;
  steps?: boolean;
}

export interface ResolvedSatteriPreset {
  environment: BuildEnvironment;
  features: Record<SatteriFeature, boolean>;
  transforms: readonly SatteriTransform[];
  extensions: readonly MarkedExtension[];
  outputFormat: "program" | "function-body";
  valueToExport: readonly string[];
}

const defaultTransforms: readonly SatteriTransform[] = [
  {
    name: "admonition-title",
    transform: (markdown) =>
      markdown.replaceAll(
        /^:::(tip|info|note|warning|caution)[ \t]+([^\n]+)$/gm,
        (_match, kind: string, title: string) =>
          `:::${kind}\n**${title.trim()}**`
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
      context.data["features"] &&
      (context.data["features"] as Record<string, boolean>)["mermaid"]
        ? html.replaceAll(
            /<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g,
            '<div class="ngxdocs-mermaid" data-mermaid>$1</div>'
          )
        : html,
  },
  {
    name: "table-wrapper",
    phase: "post",
    transform: (html) =>
      html
        .replaceAll(/<table>/g, '<div class="ngxdocs-table"><table>')
        .replaceAll(/<\/table>/g, "</table></div>"),
  },
];

export function applySatteriPreset(options: SatteriPresetOptions = {}) {
  return async (
    environment: BuildEnvironment = "bundler"
  ): Promise<ResolvedSatteriPreset> => {
    const minimal = options.preset === "minimal";
    return {
      environment,
      extensions: minimal
        ? [...(options.extensions ?? [])]
        : createMarkdownPreset({
            admonitions: options.admonitions,
            extensions: options.extensions,
            steps: options.steps,
            tabs: options.tabs,
          }),
      features: {
        directive: !minimal,
        gfm: !minimal,
        math: false,
        mermaid: !minimal,
        ...options.features,
      },
      outputFormat: environment === "runtime" ? "function-body" : "program",
      transforms: [
        ...(minimal ? [] : defaultTransforms),
        ...(options.transforms ?? []),
      ],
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
  options: CompileSatteriOptions = {}
): Promise<SatteriCompileResult> {
  const preset = await applySatteriPreset(options)(options.environment);
  const dependencies = new Set<string>();
  const data = { ...options.data, features: preset.features };
  const context: SatteriTransformContext = {
    data,
    dependencies,
    environment: preset.environment,
  };
  let value = markdown;
  for (const transform of preset.transforms) {
    if ((transform.phase ?? "pre") === "pre") {
      value = await transform.transform(value, context);
    }
  }
  const parser = new Marked(...preset.extensions);
  value = await parser.parse(value, { async: true });
  for (const transform of preset.transforms) {
    if (transform.phase === "post") {
      value = await transform.transform(value, context);
    }
  }
  return { data, dependencies: [...dependencies], html: value, preset };
}

function addHeadingAnchors(html: string): string {
  const used = new Map<string, number>();
  return html.replaceAll(
    /<h([1-6])>([\s\S]*?)<\/h\1>/g,
    (_match, level: string, inner: string) => {
      const base =
        inner
          .replaceAll(/<[^>]+>/g, "")
          .toLowerCase()
          .replaceAll(/[^a-z0-9\s-]/g, "")
          .trim()
          .replaceAll(/\s+/g, "-") || "section";
      const count = used.get(base) ?? 0;
      used.set(base, count + 1);
      const id = count === 0 ? base : `${base}-${count}`;
      return `<h${level} id="${id}">${inner}<a class="heading-anchor" href="#${id}" aria-label="Link to ${id}">#</a></h${level}>`;
    }
  );
}
