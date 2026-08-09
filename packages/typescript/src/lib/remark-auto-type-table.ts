import type { Root } from "mdast";
import type { Transformer } from "unified";
import { visit } from "unist-util-visit";

import type { MarkdownRenderer, ShikiOptions } from "../markdown.js";
import { createGenerator } from "./base.js";
import type { Generator } from "./base.js";
import type { GenerateTypeTableOptions } from "./type-table.js";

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

interface MdxAttribute {
  type?: string;
  name?: string;
  value?: unknown;
}

interface MdxNode {
  type: string;
  name?: string;
  attributes?: MdxAttribute[];
  children?: unknown[];
  position?: { start: { line: number; column: number } };
}

/** Compile auto-type-table MDX nodes to Angular `TypeTable` component data. */
export function remarkAutoTypeTable(
  config: RemarkAutoTypeTableOptions = {}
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
            throw new TypeError(
              `invalid type for attribute ${attribute.name}, expected: string`
            );
          }
          props[attribute.name] = attribute.value;
        } else {
          forwarded.push(attribute);
        }
      }

      queue.push(
        (async () => {
          let basePath = props.cwd
            ? (file?.cwd ?? process.cwd())
            : generateOptions.basePath;
          if (file?.dirname) {
            basePath ??= file.dirname;
          }
          const docs = await generator.generateTypeTable(props, {
            ...generateOptions,
            basePath,
          });
          Object.assign(node, {
            children: docs.map((doc) => ({
              attributes: [
                {
                  name: "id",
                  type: "mdxJsxAttribute",
                  value: `type-table-${doc.id}`,
                },
                {
                  name: "docs",
                  type: "mdxJsxAttribute",
                  value: {
                    data: {
                      estree: {
                        body: [
                          {
                            expression: valueToEstree(doc),
                            type: "ExpressionStatement",
                          },
                        ],
                        sourceType: "module",
                        type: "Program",
                      },
                    },
                    type: "mdxJsxAttributeValueExpression",
                    value:
                      config.remarkStringify === false
                        ? ""
                        : JSON.stringify(doc, null, 2),
                  },
                },
                ...forwarded,
              ],
              children: [],
              name: outputName,
              type: "mdxJsxFlowElement",
            })),
            type: "root",
          } satisfies Pick<MdxNode, "type" | "children">);
        })()
      );
      return "skip";
    });
    await Promise.all(queue);
    return tree;
  };
}

function valueToEstree(value: unknown): Record<string, unknown> {
  if (Array.isArray(value)) {
    return { elements: value.map(valueToEstree), type: "ArrayExpression" };
  }
  if (value && typeof value === "object") {
    return {
      properties: Object.entries(value).map(([key, entry]) => ({
        computed: false,
        key: { raw: JSON.stringify(key), type: "Literal", value: key },
        kind: "init",
        method: false,
        shorthand: false,
        type: "Property",
        value: valueToEstree(entry),
      })),
      type: "ObjectExpression",
    };
  }
  return { raw: JSON.stringify(value), type: "Literal", value };
}
