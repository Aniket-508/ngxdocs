import type { Root } from "mdast";
import type { Transformer } from "unified";
import { visit } from "unist-util-visit";
import { createGenerator, type Generator } from "./base.js";
import type { GenerateTypeTableOptions } from "./type-table.js";
import type { MarkdownRenderer, ShikiOptions } from "../markdown.js";

export interface RemarkAutoTypeTableOptions {
  /** @defaultValue 'auto-type-table' */
  name?: string;
  /** @defaultValue 'TypeTable' */
  outputName?: string;
  shiki?: ShikiOptions;
  renderMarkdown?: MarkdownRenderer["renderMarkdownToHast"];
  renderType?: MarkdownRenderer["renderTypeToHast"];
  options?: GenerateTypeTableOptions;
  remarkStringify?: boolean;
  generator?: Generator;
  /** Legacy alias for `outputName`. */
  componentName?: string;
  /** Legacy alias for `options.basePath`. */
  basePath?: string;
}

export interface TypeTableProps {
  path?: string;
  name?: string;
  type?: string;
  cwd?: true;
}

type MdxAttribute = {
  type?: string;
  name?: string;
  value?: unknown;
};

type MdxNode = {
  type: string;
  name?: string;
  attributes?: MdxAttribute[];
  children?: unknown[];
  position?: { start: { line: number; column: number } };
};

/** Compile auto-type-table MDX nodes to Angular `TypeTable` component data. */
export function remarkAutoTypeTable(
  config: RemarkAutoTypeTableOptions = {},
): Transformer<Root, Root> {
  const inputName = config.name ?? "auto-type-table";
  const outputName = config.outputName ?? config.componentName ?? "TypeTable";
  const generator = config.generator ?? createGenerator();
  const generateOptions: GenerateTypeTableOptions = {
    ...config.options,
    basePath: config.options?.basePath ?? config.basePath,
  };

  return async (tree, file) => {
    const queue: Promise<void>[] = [];
    visit(tree, "mdxJsxFlowElement", (rawNode) => {
      const node = rawNode as unknown as MdxNode;
      if (
        node.name !== inputName &&
        !(inputName === "auto-type-table" && node.name === "AutoTypeTable")
      ) {
        return;
      }

      const props: TypeTableProps = {};
      const forwarded: MdxAttribute[] = [];
      for (const attribute of node.attributes ?? []) {
        if (attribute.type && attribute.type !== "mdxJsxAttribute") {
          forwarded.push(attribute);
          continue;
        }
        if (attribute.name === "cwd") {
          props.cwd = true;
        } else if (
          attribute.name === "path" ||
          attribute.name === "name" ||
          attribute.name === "type"
        ) {
          if (typeof attribute.value !== "string") {
            throw new Error(`invalid type for attribute ${attribute.name}, expected: string`);
          }
          props[attribute.name] = attribute.value;
        } else {
          forwarded.push(attribute);
        }
      }

      queue.push(
        (async () => {
          let basePath = props.cwd ? (file?.cwd ?? process.cwd()) : generateOptions.basePath;
          if (file?.dirname) basePath ??= file.dirname;
          const docs = await generator.generateTypeTable(props, { ...generateOptions, basePath });
          Object.assign(node, {
            type: "root",
            children: docs.map((doc) => ({
              type: "mdxJsxFlowElement",
              name: outputName,
              attributes: [
                {
                  type: "mdxJsxAttribute",
                  name: "id",
                  value: `type-table-${doc.id}`,
                },
                {
                  type: "mdxJsxAttribute",
                  name: "docs",
                  value: {
                    type: "mdxJsxAttributeValueExpression",
                    value: config.remarkStringify === false ? "" : JSON.stringify(doc, null, 2),
                    data: {
                      estree: {
                        type: "Program",
                        sourceType: "module",
                        body: [{ type: "ExpressionStatement", expression: valueToEstree(doc) }],
                      },
                    },
                  },
                },
                ...forwarded,
              ],
              children: [],
            })),
          } satisfies Pick<MdxNode, "type" | "children">);
        })(),
      );
      return "skip";
    });
    await Promise.all(queue);
    return tree;
  };
}

function valueToEstree(value: unknown): Record<string, unknown> {
  if (Array.isArray(value)) {
    return { type: "ArrayExpression", elements: value.map(valueToEstree) };
  }
  if (value && typeof value === "object") {
    return {
      type: "ObjectExpression",
      properties: Object.entries(value).map(([key, entry]) => ({
        type: "Property",
        kind: "init",
        method: false,
        shorthand: false,
        computed: false,
        key: { type: "Literal", value: key, raw: JSON.stringify(key) },
        value: valueToEstree(entry),
      })),
    };
  }
  return { type: "Literal", value, raw: JSON.stringify(value) };
}
