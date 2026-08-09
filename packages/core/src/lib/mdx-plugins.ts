export interface CodeBlockAttributes {
  title?: string;
  icon?: string;
  lineNumbers?: boolean;
  highlight?: string;
  [key: string]: string | boolean | undefined;
}

export interface MarkdownTransformContext {
  data: Record<string, unknown>;
}

export interface MarkdownTransform {
  name: string;
  phase?: "pre" | "post";
  transform(
    value: string,
    context: MarkdownTransformContext
  ): string | Promise<string>;
}

export function defineMarkdownTransform(
  name: string,
  transform: MarkdownTransform["transform"] = (value) => value,
  phase: MarkdownTransform["phase"] = "pre"
): MarkdownTransform {
  return { name, phase, transform };
}

export function parseCodeBlockAttributes(meta = ""): CodeBlockAttributes {
  const result: CodeBlockAttributes = {};
  for (const match of meta.matchAll(
    /([\w-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s]+)))?/g
  )) {
    result[match[1]] = match[2] ?? match[3] ?? match[4] ?? true;
  }
  return result;
}

export function generateCodeBlockTabs(
  blocks: readonly { label?: string; code: string; language?: string }[]
) {
  return {
    items: blocks.map((block, index) => ({
      ...block,
      label: block.label ?? block.language ?? `Tab ${index + 1}`,
    })),
    type: "code-tabs" as const,
  };
}

export function defaultStringifier() {
  return (value: unknown): string =>
    typeof value === "string" ? value : JSON.stringify(value, null, 2);
}

export function transformerIcon() {
  return { name: "ngxdocs-icon" };
}

export function transformerTab() {
  return { name: "ngxdocs-tab" };
}

export function renderPlaceholder(
  template: string,
  data: Record<string, unknown>
): string {
  return template.replaceAll(
    /\{\{\s*([\w.]+)\s*\}\}/g,
    (_match: string, path: string) => {
      const value = path
        .split(".")
        .reduce(
          (current: unknown, key: string): unknown =>
            current && typeof current === "object"
              ? (current as Record<string, unknown>)[key]
              : undefined,
          data as unknown
        );
      return value == null ? "" : String(value);
    }
  );
}

export const rehypeCodeDefaultOptions = {
  themes: { dark: "github-dark", light: "github-light" },
} as const;

export function rehypeCode(options: Record<string, unknown> = {}) {
  return {
    name: "rehype-code",
    options: { ...rehypeCodeDefaultOptions, ...options },
  };
}

export function remarkGfm(options: Record<string, unknown> = {}) {
  return { name: "remark-gfm", options };
}

export function remarkMdxFiles(options: Record<string, unknown> = {}) {
  return { name: "remark-mdx-files", options };
}

export function transformerIconPlugin(options: Record<string, unknown> = {}) {
  return { name: "transformer-icon", options };
}

export function rehypeToc() {
  return defineMarkdownTransform(
    "rehype-toc",
    (html, context) => {
      context.data["toc"] = [
        ...html.matchAll(/<h([1-6])(?:[^>]*id="([^"]+)")?[^>]*>(.*?)<\/h\1>/g),
      ].map((match) => ({
        depth: Number(match[1]),
        id: match[2] ?? "",
        title: match[3].replaceAll(/<[^>]+>/g, ""),
      }));
      return html;
    },
    "post"
  );
}

export function remarkAdmonition() {
  return defineMarkdownTransform("remark-admonition", (value) =>
    value.replaceAll(
      /^:::(note|tip|info|warning|caution)(?:\s+([^\n]+))?$/gm,
      (_match, kind: string, title?: string) =>
        `> [!${kind.toUpperCase()}]${title ? ` ${title}` : ""}`
    )
  );
}

export function remarkBlockId() {
  return defineMarkdownTransform("remark-block-id", (value, context) => {
    context.data["blockIds"] = [
      ...value.matchAll(/(?:^|\s)\^([\w-]+)\s*$/gm),
    ].map((match) => match[1]);
    return value;
  });
}

export function remarkCodeTab() {
  return defineMarkdownTransform("remark-code-tab", (value) =>
    value.replaceAll(
      /^```([\w-]+)\s+tab="([^"]+)"/gm,
      '```$1 title="$2" data-code-tab'
    )
  );
}

export function remarkDirectiveAdmonition() {
  return remarkAdmonition();
}

export function remarkFeedbackBlock() {
  return defineMarkdownTransform("remark-feedback-block", (value) =>
    value.replaceAll(
      /^:::feedback\s*$/gm,
      "<ngxdocs-feedback></ngxdocs-feedback>"
    )
  );
}

export function remarkHeading() {
  return defineMarkdownTransform("remark-heading", (value, context) => {
    context.data["headings"] = [...value.matchAll(/^(#{1,6})\s+(.+)$/gm)].map(
      (match) => ({
        depth: match[1].length,
        title: match[2],
      })
    );
    return value;
  });
}

export function remarkImage() {
  return defineMarkdownTransform("remark-image", (value) =>
    value.replaceAll(
      /!\[([^\]]*)\]\(([^\s)]+)\s+"(\d+)x(\d+)"\)/g,
      '![$1]($2){width="$3" height="$4"}'
    )
  );
}

export function remarkLLMs() {
  return defineMarkdownTransform("remark-llms", (value, context) => {
    context.data["llms"] = value.replaceAll(/<[^>]+>/g, "");
    return value;
  });
}

export function remarkMdxMermaid() {
  return defineMarkdownTransform("remark-mdx-mermaid", (value) =>
    value.replaceAll(
      /```mermaid\n([\s\S]*?)```/g,
      '<ngxdocs-mermaid source="$1"></ngxdocs-mermaid>'
    )
  );
}

export function remarkNpm() {
  return defineMarkdownTransform("remark-npm", (value) =>
    value.replaceAll(
      /`npm install ([^`]+)`/g,
      "`npm install $1` / `pnpm add $1` / `yarn add $1`"
    )
  );
}

export function remarkSteps() {
  return defineMarkdownTransform("remark-steps", (value) =>
    value
      .replaceAll(/^:::steps\s*$/gm, '<ol class="ngxdocs-steps">')
      .replaceAll(/^:::endsteps\s*$/gm, "</ol>")
  );
}

export function remarkStructure() {
  return defineMarkdownTransform("remark-structure", (value, context) => {
    context.data["structure"] = {
      codeBlocks: [...value.matchAll(/^```/gm)].length / 2,
      headings: [...value.matchAll(/^(#{1,6})\s+(.+)$/gm)].length,
    };
    return value;
  });
}
