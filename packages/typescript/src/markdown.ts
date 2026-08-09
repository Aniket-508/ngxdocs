import type { ElementContent, Nodes } from "hast";
import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import { codeToHast } from "shiki";
import type {
  BundledTheme,
  CodeOptionsThemes,
  CodeToHastOptionsCommon,
} from "shiki";

export interface MarkdownRenderer {
  renderTypeToHast: (type: string) => Nodes | Promise<Nodes>;
  renderMarkdownToHast: (markdown: string) => Nodes | Promise<Nodes>;
}

export type ShikiOptions = Omit<CodeToHastOptionsCommon, "lang"> &
  CodeOptionsThemes<BundledTheme>;

export function markdownRenderer(options?: ShikiOptions): MarkdownRenderer {
  const processor = remark().use(remarkGfm).use(remarkRehype);
  return {
    renderMarkdownToHast(markdown) {
      const normalized = markdown.replace(/{@link (?<link>[^}]*)}/g, "$1");
      return processor.run(processor.parse(normalized));
    },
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
        children: children as ElementContent[],
        properties: { className: ["shiki"] },
        tagName: "span",
        type: "element",
      };
    },
  };
}
