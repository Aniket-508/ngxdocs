import { createTransformerFactory, rendererRich } from "@shikijs/twoslash";
import type {
  TransformerTwoslashIndexOptions,
  TwoslashTypesCache,
} from "@shikijs/twoslash";
import type { Element, ElementContent } from "hast";
import type { Code } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { defaultHandlers, toHast } from "mdast-util-to-hast";
import type {
  ShikiTransformer,
  ShikiTransformerContext,
  ShikiTransformerContextCommon,
} from "shiki";
import { ShikiError } from "shiki/core";
import { createTwoslasher } from "twoslash";
import type { TwoslashInstance } from "twoslash";
import type { ModuleResolutionKind } from "typescript";

export type { TwoslashTypesCache };

export type TransformerTwoslashOptions = TransformerTwoslashIndexOptions;

let cachedInstance: TwoslashInstance | undefined;

// This is highly inspired by https://github.com/shikijs/shiki/blob/main/packages/vitepress-twoslash
/**
 * This transformer **must** be used with the `rehype-code` plugin of Fumadocs.
 */
export function transformerTwoslash(
  _options: TransformerTwoslashOptions = {}
): ShikiTransformer {
  const ignoreClass = "nd-copy-ignore";
  const {
    twoslashOptions = {},
    rendererRich: rendererOptions,
    ...rest
  } = _options;

  // Lazy load Twoslash instance so it works on serverless platforms
  function lazyInstance(): TwoslashInstance {
    function get() {
      return (cachedInstance ??= createTwoslasher({
        ...twoslashOptions,
        compilerOptions: {
          baseUrl: undefined,
          moduleResolution: 100 satisfies ModuleResolutionKind.Bundler,
          ...twoslashOptions.compilerOptions,
        },
      }));
    }

    const wrapper: TwoslashInstance = (...args) => get()(...args);

    wrapper.getCacheMap = () => get().getCacheMap();
    return wrapper;
  }

  const renderer = rendererRich({
    classExtra: ignoreClass,
    queryRendering: "line",
    renderMarkdown,
    renderMarkdownInline,
    ...rendererOptions,
    hast: {
      hoverCompose: ({ popup, token }) => [
        popup,
        {
          children: [token],
          properties: {},
          tagName: "PopupTrigger",
          type: "element",
        },
      ],
      hoverPopup: {
        properties: {
          class: ignoreClass,
        },
        tagName: "PopupContent",
      },
      hoverToken: {
        tagName: "Popup",
      },
      nodesHighlight: {
        class: "highlighted-word twoslash-highlighted",
      },
      popupDocs: {
        class: "prose twoslash-popup-docs",
      },
      popupDocsTags: {
        class: "prose twoslash-popup-docs twoslash-popup-docs-tags",
      },
      popupTypes: {
        children: (v) => {
          if (
            v.length === 1 &&
            v[0].type === "element" &&
            v[0].tagName === "pre"
          ) {
            return v;
          }

          return [
            {
              children: v,
              properties: {
                class: "twoslash-popup-code",
              },
              tagName: "code",
              type: "element",
            },
          ];
        },
        class: "twoslash shiki fd-codeblock prose-no-margin",
        tagName: "div",
      },
      ...rendererOptions?.hast,
    },
  });

  const fn = renderer.lineQuery!;
  renderer.lineQuery = function lineQuery(
    this: ShikiTransformerContext,
    ...args
  ) {
    const result = fn.call(this, ...args);
    // This may break if Shiki updates, need more attention
    // @ts-expect-error -- extract offset
    const child = result[0].children[0];
    // @ts-expect-error -- attend offset as span
    result[0].children[0] = {
      children: [child],
      tagName: "span",
      type: "element",
    };
    return result;
  };
  return createTransformerFactory(
    lazyInstance(),
    renderer
  )({
    explicitTrigger: true,
    ...rest,
  });
}

function renderMarkdown(
  this: ShikiTransformerContextCommon,
  md: string
): ElementContent[] {
  const mdast = fromMarkdown(
    md.replaceAll(/{@link (?<link>[^}]*)}/g, "$1"), // Replace jsdoc links
    { mdastExtensions: [gfmFromMarkdown()] }
  );

  const onCode = (lang: string, node: Code) =>
    this.codeToHast(node.value, {
      ...this.options,
      lang,
      meta: node.meta
        ? {
            __raw: node.meta,
          }
        : {},
      transformers: [],
    }).children[0] as Element;

  return (
    toHast(mdast, {
      handlers: {
        code: (state, node: Code) => {
          const { lang } = node;
          if (!lang) {
            return defaultHandlers.code(state, node);
          }

          try {
            return onCode(lang, node);
          } catch (error) {
            const def = defaultHandlers.code(state, node);

            if (error instanceof ShikiError) {
              const meta = this.meta as typeof this.meta & {
                _fd_postprocess?: ((context: {
                  highlighter: {
                    loadLanguage: (language: never) => Promise<void>;
                  };
                }) => Promise<void>)[];
              };
              meta._fd_postprocess ??= [];
              meta._fd_postprocess.push(async ({ highlighter }) => {
                await highlighter.loadLanguage(lang as never);
                Object.assign(def, onCode(lang, node));
              });

              return def;
            }

            if (error instanceof Error) {
              console.error(
                `[ngxdocs-twoslash] encountered an error when highlighting codeblock in a Twoslash popup: ${error.message}`
              );
            }

            return def;
          }
        },
      },
    }) as Element
  ).children;
}

function renderMarkdownInline(
  this: ShikiTransformerContextCommon,
  md: string,
  context?: string
): ElementContent[] {
  const text =
    context === "tag:param" ? md.replace(/^(?<link>[\w$-]+)/, "`$1` ") : md;

  const children = renderMarkdown.call(this, text);
  if (
    children.length === 1 &&
    children[0].type === "element" &&
    children[0].tagName === "p"
  ) {
    return children[0].children;
  }
  return children;
}

export { analyzeTwoslash } from "./analyze.js";
export type {
  AnalyzeTwoslashOptions,
  TwoslashDiagnostic,
  TwoslashQuery,
  TwoslashResult,
} from "./analyze.js";
