import { createSource } from "ngxdocs-core";
import type { DocsContentFile, DocsSource, DocsTocItem } from "ngxdocs-core";

export interface BaseHubRichTextNode {
  type?: string;
  text?: string;
  content?: readonly BaseHubRichTextNode[];
  marks?: readonly { type?: string; attrs?: { href?: string } }[];
}

export interface ParseTOCOptions<Title = unknown> {
  node: BaseHubRichTextNode | readonly BaseHubRichTextNode[];
  /** @default 0 */
  initialLevel?: number;
  /** Render the linked rich-text node after its link mark has been removed. */
  render: (node: BaseHubRichTextNode) => Title;
}

export interface BaseHubTocItem<Title = unknown> {
  depth: number;
  url: string;
  title: Title;
}

export interface LegacyParseTocOptions {
  initialLevel?: number;
  render?: (nodes: readonly BaseHubRichTextNode[]) => string;
}

export interface BaseHubDocument {
  id: string;
  title: string;
  slug: string;
  description?: string;
  body: string;
  richText?: BaseHubRichTextNode;
  toc?: readonly DocsTocItem[];
  updatedAt?: string;
  [key: string]: unknown;
}

export interface BaseHubSourceOptions {
  fetchPages: () => Promise<readonly BaseHubDocument[]>;
  basePath?: string;
}

export interface BaseHubSource {
  load(): Promise<DocsSource>;
  invalidate(): void;
}

export function parseToc<Title>(
  options: ParseTOCOptions<Title>
): BaseHubTocItem<Title>[];
export function parseToc(
  node: BaseHubRichTextNode,
  options?: LegacyParseTocOptions
): DocsTocItem[];
export function parseToc<Title>(
  input: ParseTOCOptions<Title> | BaseHubRichTextNode,
  legacyOptions: LegacyParseTocOptions = {}
): BaseHubTocItem<Title>[] | DocsTocItem[] {
  if (isParseTocOptions(input)) {
    return parseStructuredToc(input);
  }

  const node = input;
  const options = legacyOptions;
  const items: DocsTocItem[] = [];
  const initialLevel = options.initialLevel ?? 0;

  const visit = (current: BaseHubRichTextNode, depth: number): void => {
    const children = current.content ?? [];
    if (current.type === "listItem") {
      const paragraph = children.find((child) => child.type === "paragraph");
      const linked = paragraph ? findLinkedText(paragraph) : undefined;
      if (paragraph && linked) {
        const rendered =
          options.render?.(paragraph.content ?? []) ?? collectText(paragraph);
        const id = linked.href.replace(/^#/, "");
        if (id) {
          items.push({
            id,
            level: Math.max(1, initialLevel + depth),
            text: rendered,
          });
        }
      }
    }
    const nextDepth = current.type === "orderedList" ? depth + 1 : depth;
    for (const child of children) {
      visit(child, nextDepth);
    }
  };

  visit(node, 0);
  return items;
}

function parseStructuredToc<Title>(
  options: ParseTOCOptions<Title>
): BaseHubTocItem<Title>[] {
  const { node: root, render, initialLevel = 0 } = options;
  const results: BaseHubTocItem<Title>[] = [];

  const next = (node: BaseHubRichTextNode, level = initialLevel): void => {
    if (node.type === "text" || !node.content) {
      return;
    }

    for (const item of node.content) {
      if (item.type === "orderedList" || item.type === "listItem") {
        next(item, level + 1);
        continue;
      }

      if (item.type !== "paragraph" || !item.content?.length) {
        continue;
      }

      for (const text of findTextNodes(item.content[0])) {
        const mark = text.marks?.find((candidate) => candidate.type === "link");
        const href = mark?.attrs?.href;
        if (!href) {
          continue;
        }

        results.push({
          depth: level + 1,
          title: render({
            ...text,
            marks: text.marks?.filter((candidate) => candidate.type !== "link"),
          }),
          url: href,
        });
      }
    }
  };

  const roots: readonly BaseHubRichTextNode[] = Array.isArray(root)
    ? root
    : [root as BaseHubRichTextNode];
  for (const node of roots) {
    next(node);
  }

  return results;
}

export function createBaseHubSource(
  options: BaseHubSourceOptions
): BaseHubSource {
  let cached: Promise<DocsSource> | undefined;
  return {
    invalidate() {
      cached = undefined;
    },
    load() {
      cached ??= options.fetchPages().then((documents) => {
        const files: DocsContentFile[] = documents.map((document, order) => ({
          attributes: {
            basehubId: document.id,
            description: document.description,
            order,
            title: document.title,
            updatedAt: document.updatedAt,
          },
          content: document.body,
          filename: `${document.slug}.md`,
          slug: document.slug,
          toc:
            document.toc ??
            (document.richText ? parseToc(document.richText) : []),
        }));
        return createSource(files, { basePath: options.basePath });
      });
      return cached;
    },
  };
}

export async function verifyBaseHubWebhook(
  body: string | Uint8Array,
  signature: string | null | undefined,
  secret: string
): Promise<boolean> {
  if (!signature || !secret || !globalThis.crypto?.subtle) {
    return false;
  }
  const bytes =
    typeof body === "string" ? new TextEncoder().encode(body) : body;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { hash: "SHA-256", name: "HMAC" },
    false,
    ["sign"]
  );
  const payload = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
  const digest = new Uint8Array(await crypto.subtle.sign("HMAC", key, payload));
  const actual = [...digest]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  const expected = signature.replace(/^sha256=/, "").toLowerCase();
  return constantTimeEqual(actual, expected);
}

function findLinkedText(
  node: BaseHubRichTextNode
): { href: string } | undefined {
  if (node.text) {
    const href = node.marks?.find((mark) => mark.type === "link")?.attrs?.href;
    if (href?.startsWith("#")) {
      return { href };
    }
  }
  for (const child of node.content ?? []) {
    const result = findLinkedText(child);
    if (result) {
      return result;
    }
  }
  return undefined;
}

function findTextNodes(node: BaseHubRichTextNode): BaseHubRichTextNode[] {
  if (node.type === "text") {
    return [node];
  }
  return node.content?.flatMap(findTextNodes) ?? [];
}

function isParseTocOptions<Title>(
  input: ParseTOCOptions<Title> | BaseHubRichTextNode
): input is ParseTOCOptions<Title> {
  return "node" in input && typeof input.render === "function";
}

function collectText(node: BaseHubRichTextNode): string {
  return `${node.text ?? ""}${(node.content ?? []).map(collectText).join("")}`.trim();
}

function constantTimeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) {
    return false;
  }
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) {
    mismatch |=
      (left.codePointAt(index) ?? 0) ^ (right.codePointAt(index) ?? 0);
  }
  return mismatch === 0;
}
