import type { DocsTocItem } from "./source";

export interface FrontmatterOutput<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  attributes: T;
  body: string;
}

/** Parse the YAML-like frontmatter commonly used by Markdown documentation. */
export function frontmatter<
  T extends Record<string, unknown> = Record<string, unknown>,
>(input: string): FrontmatterOutput<T> {
  if (!input.startsWith("---")) {
    return { attributes: {} as T, body: input };
  }
  const end = input.indexOf("\n---", 3);
  if (end === -1) {
    return { attributes: {} as T, body: input };
  }
  const attributes: Record<string, unknown> = {};
  for (const line of input.slice(3, end).split(/\r?\n/)) {
    const match = /^\s*([^:#]+):\s*(.*?)\s*$/.exec(line);
    if (!match) {
      continue;
    }
    attributes[match[1].trim()] = parseFrontmatterValue(match[2]);
  }
  return {
    attributes: attributes as T,
    body: input.slice(end + 4).replace(/^\r?\n/, ""),
  };
}

export interface MarkdownRendererOptions {
  escapeHtml?: boolean;
  headingAnchors?: boolean;
}

export interface MarkdownRenderer {
  render(markdown: string): Promise<string>;
}

export function createMarkdownRenderer(
  options: MarkdownRendererOptions = {}
): MarkdownRenderer {
  return { render: async (markdown) => renderMarkdown(markdown, options) };
}

export function renderMarkdown(
  markdown: string,
  options: MarkdownRendererOptions = {}
): string {
  const safe = options.escapeHtml === false ? markdown : escapeHtml(markdown);
  const lines = safe.split(/\r?\n/);
  const html: string[] = [];
  let codeLanguage = "";
  let code: string[] | undefined;
  for (const line of lines) {
    const fence = /^```([^\s]*)/.exec(line);
    if (fence) {
      if (code) {
        html.push(
          `<pre><code${codeLanguage ? ` class="language-${codeLanguage}"` : ""}>${code.join("\n")}</code></pre>`
        );
        code = undefined;
      } else {
        codeLanguage = fence[1];
        code = [];
      }
      continue;
    }
    if (code) {
      code.push(line);
      continue;
    }
    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    if (heading) {
      const id = slugify(stripMarkdown(heading[2]));
      html.push(
        `<h${heading[1].length}${options.headingAnchors === false ? "" : ` id="${id}"`}>${inlineMarkdown(heading[2])}</h${heading[1].length}>`
      );
    } else if (/^\s*[-*]\s+/.test(line)) {
      const item = inlineMarkdown(line.replace(/^\s*[-*]\s+/, ""));
      if (!html.at(-1)?.startsWith("<ul data-open")) {
        html.push("<ul data-open>");
      }
      html.push(`<li>${item}</li>`);
    } else if (line.trim()) {
      html.push(`<p>${inlineMarkdown(line)}</p>`);
    } else {
      if (html[html.length - 1]?.startsWith("<li>")) {
        html.push("</ul>");
      }
    }
  }
  if (code) {
    html.push(
      `<pre><code${codeLanguage ? ` class="language-${codeLanguage}"` : ""}>${code.join("\n")}</code></pre>`
    );
  }
  if (html.at(-1)?.startsWith("<li>")) {
    html.push("</ul>");
  }
  return html.join("\n").replace("<ul data-open>", "<ul>");
}

export interface TableOfContentsItem extends DocsTocItem {
  title: string;
  depth: number;
}

export function getTableOfContents(content: string): TableOfContentsItem[] {
  return [...content.matchAll(/^(#{1,6})\s+(.+)$/gm)].map((match) => {
    const title = stripMarkdown(match[2]).trim();
    const depth = match[1].length;
    return { depth, id: slugify(title), level: depth, text: title, title };
  });
}

export interface GithubLastEditOptions {
  owner: string;
  repo: string;
  path: string;
  branch?: string;
  token?: string;
  fetch?: typeof fetch;
}

export async function getGithubLastEdit(
  options: GithubLastEditOptions
): Promise<Date | undefined> {
  const request = options.fetch ?? fetch;
  const url = new URL(
    `https://api.github.com/repos/${options.owner}/${options.repo}/commits`
  );
  url.searchParams.set("path", options.path);
  url.searchParams.set("sha", options.branch ?? "main");
  url.searchParams.set("per_page", "1");
  const response = await request(url, {
    headers: {
      accept: "application/vnd.github+json",
      ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
    },
  });
  if (!response.ok) {
    return undefined;
  }
  const commits = (await response.json()) as {
    commit?: { committer?: { date?: string } };
  }[];
  const date = commits[0]?.commit?.committer?.date;
  return date ? new Date(date) : undefined;
}

export interface MdxPresetOptions {
  environment?: "bundler" | "runtime";
  remarkPlugins?: readonly unknown[];
  rehypePlugins?: readonly unknown[];
}

export function mdxPreset(options: MdxPresetOptions = {}) {
  return Promise.resolve({
    outputFormat:
      options.environment === "runtime" ? "function-body" : "program",
    rehypePlugins: [...(options.rehypePlugins ?? [])],
    remarkPlugins: [...(options.remarkPlugins ?? [])],
  });
}

export interface HighlightOptions {
  lang?: string;
  theme?: string | { light: string; dark: string };
}

export async function highlight(
  code: string,
  options: HighlightOptions = {}
): Promise<string> {
  const language = options.lang ?? "text";
  return `<pre class="shiki ngxdocs-code" data-language="${escapeHtml(language)}"><code>${escapeHtml(code)}</code></pre>`;
}

export async function highlightHast(
  code: string,
  options: HighlightOptions = {}
) {
  return {
    children: [
      {
        children: [{ type: "text", value: code }],
        properties: {
          className: ["shiki"],
          "data-language": options.lang ?? "text",
        },
        tagName: "pre",
        type: "element",
      },
    ],
    type: "root",
  } as const;
}

export const defaultThemes = {
  dark: "github-dark",
  light: "github-light",
} as const;

export function createShikiFactory(
  config: { init?: () => unknown | Promise<unknown> } = {}
) {
  let instance: unknown;
  return {
    async get() {
      instance ??= await config.init?.();
      return instance;
    },
    highlight,
    highlightHast,
  };
}

export const defaultShikiFactory = createShikiFactory();
export const wasmShikiFactory = createShikiFactory();

function parseFrontmatterValue(value: string): unknown {
  if (value === "true") {
    return true;
  }
  if (value === "false") {
    return false;
  }
  if (value === "null") {
    return null;
  }
  if (/^-?\d+(?:\.\d+)?$/.test(value)) {
    return Number(value);
  }
  if (value.startsWith("[") && value.endsWith("]")) {
    return value
      .slice(1, -1)
      .split(",")
      .map((entry) => parseFrontmatterValue(entry.trim()));
  }
  return value.replaceAll(/^['"]|['"]$/g, "");
}

function inlineMarkdown(value: string): string {
  return value
    .replaceAll(/`([^`]+)`/g, "<code>$1</code>")
    .replaceAll(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replaceAll(/\*([^*]+)\*/g, "<em>$1</em>")
    .replaceAll(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
}

function stripMarkdown(value: string): string {
  return value
    .replaceAll(/[`*_~]/g, "")
    .replaceAll(/\[([^\]]+)\]\([^)]+\)/g, "$1");
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replaceAll(/[^a-z0-9\s-]/g, "")
    .replaceAll(/\s+/g, "-");
}

function escapeHtml(value: string): string {
  return value.replaceAll(
    /[&<>"']/g,
    (character) =>
      ({ '"': "&quot;", "&": "&amp;", "'": "&#39;", "<": "&lt;", ">": "&gt;" })[
        character
      ] ?? character
  );
}
