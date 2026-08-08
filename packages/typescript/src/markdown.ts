import type { ElementContent, Nodes } from "hast";
import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import {
  codeToHast,
  type BundledTheme,
  type CodeOptionsThemes,
  type CodeToHastOptionsCommon,
} from "shiki";

export interface MarkdownRenderer {
  renderTypeToHast: (type: string) => Nodes | Promise<Nodes>;
  renderMarkdownToHast: (markdown: string) => Nodes | Promise<Nodes>;
}

export type ShikiOptions = Omit<CodeToHastOptionsCommon, "lang"> & CodeOptionsThemes<BundledTheme>;

export function markdownRenderer(options?: ShikiOptions): MarkdownRenderer {
  const processor = remark().use(remarkGfm).use(remarkRehype);
  return {
    async renderTypeToHast(type) {
      const highlighted = await codeToHast(type, {
        lang: "ts",
        theme: "github-light",
        ...options,
      });
      const pre = highlighted.children[0];
      const children =
        pre?.type === "element" && pre.children[0]?.type === "element"
          ? pre.children[0].children
          : highlighted.children;

      return {
        type: "element",
        tagName: "span",
        properties: { className: ["shiki"] },
        children: children as ElementContent[],
      };
    },
    renderMarkdownToHast(markdown) {
      const normalized = markdown.replace(/{@link (?<link>[^}]*)}/g, "$1");
      return processor.run(processor.parse(normalized));
    },
  };
}
