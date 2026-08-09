import type { Root } from "mdast";
import rehypeStringify from "rehype-stringify";
import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import type { Transformer } from "unified";
import { visit } from "unist-util-visit";

import { resolveImageSrc } from "./image-resolver.js";

const processor = remark()
  .use(remarkGfm)
  .use(remarkResolveImage)
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeStringify, { allowDangerousHtml: true });

function remarkResolveImage(): Transformer<Root, Root> {
  return (tree, file) => {
    const { pageDir, publicDir } = file.data as {
      pageDir?: string;
      publicDir?: string;
    };
    if (!pageDir || !publicDir) {
      return;
    }

    visit(tree, "image", (node, index, parent) => {
      const resolved = resolveImageSrc(node.url, pageDir, publicDir);
      if (resolved) {
        node.url = resolved;
      } else if (index !== undefined && parent) {
        parent.children.splice(index, 1);
      }
    });
  };
}

/** Convert Markdown to EPUB-compatible HTML, resolving or dropping images. */
export async function markdownToHtml(
  markdown: string,
  pageDir: string,
  publicDir: string
): Promise<string> {
  const result = await processor.process({
    data: { pageDir, publicDir },
    value: markdown,
  });
  return String(result);
}
