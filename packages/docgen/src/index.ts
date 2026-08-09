import { readFile } from "node:fs/promises";
import { dirname, extname, resolve } from "node:path";

import type { BlockContent, Code, Root, RootContent } from "mdast";
import ts from "typescript";
import type { Transformer } from "unified";
import { visit } from "unist-util-visit";
import { z } from "zod";

type Awaitable<T> = T | Promise<T>;

export interface DocGeneratorContext {
  readonly node: Code;
  readonly path: string;
  readonly cwd: string;
}

export interface DocGenerator {
  readonly name: string;
  run(
    input: unknown,
    context: DocGeneratorContext
  ): Awaitable<BlockContent | readonly BlockContent[] | undefined>;
  onFile?(tree: Root, file: { cwd: string; path: string }): Awaitable<void>;
}

export interface RemarkDocGenOptions {
  generators?: readonly DocGenerator[];
}

export function remarkDocGen(
  options: RemarkDocGenOptions = {}
): Transformer<Root, Root> {
  const generators = options.generators ?? [];
  return async (tree, file) => {
    await Promise.all(
      generators.map((generator) =>
        generator.onFile?.(tree, { cwd: file.cwd, path: file.path })
      )
    );
    const tasks: Promise<void>[] = [];
    visit(tree, "code", (node, _index, parent) => {
      if (node.lang !== "json" || !node.meta || !parent) {
        return;
      }
      const match = /doc-gen:(.+)/.exec(node.meta);
      if (!match) {
        return;
      }
      const generator = generators.find(
        (candidate) => candidate.name === match[1]
      );
      tasks.push(
        (async () => {
          let input: unknown;
          try {
            input = JSON.parse(node.value) as unknown;
          } catch (error) {
            throw new SyntaxError(
              `Invalid JSON for doc generator ${match[1]}: ${String(error)}`
            );
          }
          const result = await generator?.run(input, {
            cwd: file.cwd,
            node,
            path: file.path,
          });
          if (!result) {
            return;
          }
          const index = parent.children.indexOf(node);
          if (index === -1) {
            return;
          }
          parent.children.splice(
            index,
            1,
            ...(Array.isArray(result) ? result : [result])
          );
        })()
      );
    });
    await Promise.all(tasks);
    return tree;
  };
}

export const fileGeneratorSchema = z.object({
  codeblock: z
    .union([
      z.boolean(),
      z.object({ lang: z.string().optional(), meta: z.string().optional() }),
    ])
    .default(false),
  file: z.string(),
});

export type FileGeneratorInput = z.output<typeof fileGeneratorSchema>;

export interface FileGeneratorOptions {
  trim?: boolean;
  relative?: boolean;
}

export function fileGenerator(
  options: FileGeneratorOptions = {}
): DocGenerator {
  const trim = options.trim ?? true;
  return {
    name: "file",
    async run(input, context) {
      const parsed = fileGeneratorSchema.parse(input);
      const base = options.relative ? dirname(context.path) : context.cwd;
      const destination = resolve(base, parsed.file);
      let value = await readFile(destination, "utf8");
      if (trim) {
        value = value.trim();
      }
      if (parsed.codeblock === false) {
        return { children: [{ type: "text", value }], type: "paragraph" };
      }
      const config = parsed.codeblock === true ? {} : parsed.codeblock;
      return {
        lang: config.lang ?? extname(destination).slice(1),
        meta: config.meta,
        type: "code",
        value,
      };
    },
  };
}

export interface PackageManager {
  readonly name: string;
  command(command: string): string;
}

export interface RemarkInstallOptions {
  Tabs?: string;
  Tab?: string;
  persist?: { id: string } | false;
  packageManagers?: readonly PackageManager[];
}

export function remarkInstall(
  options: RemarkInstallOptions = {}
): Transformer<Root, Root> {
  const managers = options.packageManagers ?? defaultPackageManagers;
  return (tree) => {
    visit(tree, "code", (node) => {
      if (node.lang !== "package-install") {
        return;
      }
      const value = /^(?:npm|npx)\b/.test(node.value)
        ? node.value
        : `npm install ${node.value}`;
      const replacement = createElement(
        options.Tabs ?? "Tabs",
        [
          ...(options.persist
            ? [
                {
                  name: "groupId",
                  type: "mdxJsxAttribute",
                  value: options.persist.id,
                },
                { name: "persist", type: "mdxJsxAttribute", value: null },
              ]
            : []),
          {
            name: "items",
            type: "mdxJsxAttribute",
            value: managers.map(({ name }) => name),
          },
        ],
        managers.map((manager) =>
          createElement(
            options.Tab ?? "Tab",
            [{ name: "value", type: "mdxJsxAttribute", value: manager.name }],
            [
              {
                lang: "bash",
                meta: node.meta,
                type: "code",
                value: manager.command(value),
              },
            ]
          )
        )
      );
      Object.assign(node, replacement);
    });
    return tree;
  };
}

export interface TypeScriptToJavaScriptOptions {
  disableTrigger?: boolean;
  defaultValue?: "ts" | "js";
  persist?: { id: string } | false;
  Tabs?: string;
  Tab?: string;
  triggers?: readonly string[];
  compilerOptions?: ts.CompilerOptions;
}

export function remarkTypeScriptToJavaScript(
  options: TypeScriptToJavaScriptOptions = {}
): Transformer<Root, Root> {
  return (tree) => {
    visit(tree, "code", (node) => {
      if (node.lang !== "ts" && node.lang !== "tsx") {
        return;
      }
      const triggers = options.triggers ?? [
        "ts2js",
        "ts-to-js",
        "typescript-to-javascript",
      ];
      const triggerPattern = new RegExp(
        `(?:^|\\s)(?:${triggers.map(escapeRegExp).join("|")})(?:\\s|$)`
      );
      if (!options.disableTrigger && !triggerPattern.test(node.meta ?? "")) {
        return;
      }
      const javascript = stripTypeScript(node.value, {
        compilerOptions: options.compilerOptions,
        jsx: node.lang === "tsx",
      });
      const meta =
        (node.meta ?? "").replace(triggerPattern, " ").trim() || undefined;
      const tabs = [
        { code: node.value, label: "TypeScript", lang: node.lang, value: "ts" },
        {
          code: javascript,
          label: "JavaScript",
          lang: node.lang === "tsx" ? "jsx" : "js",
          value: "js",
        },
      ];
      const replacement = createElement(
        options.Tabs ?? "Tabs",
        [
          {
            name: "items",
            type: "mdxJsxAttribute",
            value: tabs.map((tab) => tab.label),
          },
          {
            name: "defaultValue",
            type: "mdxJsxAttribute",
            value: options.defaultValue ?? "ts",
          },
          ...(options.persist
            ? [
                {
                  name: "groupId",
                  type: "mdxJsxAttribute",
                  value: options.persist.id,
                },
              ]
            : []),
        ],
        tabs.map((tab) =>
          createElement(
            options.Tab ?? "Tab",
            [{ name: "value", type: "mdxJsxAttribute", value: tab.value }],
            [{ lang: tab.lang, meta, type: "code", value: tab.code }]
          )
        )
      );
      Object.assign(node, replacement);
    });
    return tree;
  };
}

export function stripTypeScript(
  source: string,
  options: { jsx?: boolean; compilerOptions?: ts.CompilerOptions } = {}
): string {
  const result = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      ...(options.jsx ? { jsx: ts.JsxEmit.Preserve } : {}),
      importsNotUsedAsValues: ts.ImportsNotUsedAsValues.Remove,
      ...options.compilerOptions,
    },
    fileName: options.jsx ? "snippet.tsx" : "snippet.ts",
    reportDiagnostics: true,
  });
  const errors = result.diagnostics?.filter(
    (diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error
  );
  if (errors?.length) {
    throw new SyntaxError(
      errors
        .map((diagnostic) =>
          ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")
        )
        .join("\n")
    );
  }
  return result.outputText.replace(/^\s*["']use strict["'];\s*/, "").trim();
}

export function remarkShow(
  options: {
    variables?: Record<string, unknown>;
    names?: readonly string[];
    attributes?: readonly string[];
  } = {}
): Transformer<Root, Root> {
  return async (tree, file) => {
    const tasks: Promise<void>[] = [];
    visit(tree, "mdxJsxFlowElement", (node: MdxFlowNode) => {
      if (!(options.names ?? ["show", "Show"]).includes(node.name ?? "")) {
        return;
      }
      const attribute = node.attributes.find((candidate) =>
        (options.attributes ?? ["on", "when", "value"]).includes(
          candidate.name ?? ""
        )
      );
      if (!attribute) {
        return;
      }
      tasks.push(
        (async () => {
          const condition = await evaluateShowCondition(
            attribute.value,
            options.variables ?? {},
            file
          );
          Object.assign(node, {
            attributes: [],
            children: condition ? node.children : [],
            name: null,
            type: "mdxJsxFlowElement",
          });
        })()
      );
    });
    await Promise.all(tasks);
    return tree;
  };
}

export function createElement(
  name: string,
  attributes: readonly Record<string, unknown>[],
  children: readonly unknown[] = []
): RootContent {
  return {
    attributes: attributes.map(normalizeMdxAttribute),
    children: [...children],
    name,
    type: "mdxJsxFlowElement",
  } as unknown as RootContent;
}

export function createMdxExpressionValue(
  value: unknown
): Record<string, unknown> {
  return {
    data: {
      estree: {
        body: [
          {
            expression: valueToEstree(value),
            type: "ExpressionStatement",
          },
        ],
        sourceType: "module",
        type: "Program",
      },
    },
    type: "mdxJsxAttributeValueExpression",
    value: JSON.stringify(value),
  };
}

export function readMdxAttributeValue(
  attribute: MdxAttribute | undefined,
  variables: Record<string, unknown> = {}
): unknown {
  if (!attribute) {
    return undefined;
  }
  const { value } = attribute;
  if (value === null) {
    return true;
  }
  if (typeof value !== "object" || !value) {
    return value;
  }
  const expression = value as { value?: unknown };
  if (typeof expression.value !== "string") {
    return value;
  }
  const names = Object.keys(variables);
  const evaluate = new Function(
    ...names,
    `"use strict"; return (${expression.value});`
  ) as (...args: unknown[]) => unknown;
  return evaluate(...Object.values(variables));
}

function normalizeMdxAttribute(
  attribute: Record<string, unknown>
): Record<string, unknown> {
  if (attribute["type"] !== "mdxJsxAttribute") {
    return attribute;
  }
  const { value } = attribute;
  if (value === null || typeof value === "string" || value === undefined) {
    return attribute;
  }
  if (typeof value === "object" && value && "type" in value) {
    return attribute;
  }
  return { ...attribute, value: createMdxExpressionValue(value) };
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

const defaultPackageManagers: readonly PackageManager[] = [
  { command: (command) => command, name: "npm" },
  { command: (command) => convertNpmCommand(command, "pnpm"), name: "pnpm" },
  { command: (command) => convertNpmCommand(command, "yarn"), name: "yarn" },
  { command: (command) => convertNpmCommand(command, "bun"), name: "bun" },
];

function convertNpmCommand(
  command: string,
  manager: "pnpm" | "yarn" | "bun"
): string {
  if (command.startsWith("npx ")) {
    return `${manager === "bun" ? "bunx" : `${manager} dlx`} ${command.slice(4)}`;
  }
  if (command.startsWith("npm install ")) {
    return `${manager} add ${command.slice("npm install ".length)}`;
  }
  if (command.startsWith("npm i ")) {
    return `${manager} add ${command.slice(6)}`;
  }
  if (command.startsWith("npm run ")) {
    const script = command.slice("npm run ".length);
    return manager === "yarn" ? `yarn ${script}` : `${manager} run ${script}`;
  }
  return command.replace(/^npm\b/, manager);
}

export interface MdxAttribute {
  name?: string;
  value?: unknown;
}

interface MdxFlowNode {
  type: "mdxJsxFlowElement";
  name: string | null;
  attributes: MdxAttribute[];
  children: RootContent[];
}

async function evaluateShowCondition(
  value: unknown,
  variables: Record<string, unknown>,
  file: unknown
): Promise<boolean> {
  const resolved = readMdxAttributeValue({ value }, variables);
  if (typeof resolved === "boolean") {
    return resolved;
  }
  if (resolved !== value) {
    return Boolean(
      typeof resolved === "function" ? await resolved(file) : resolved
    );
  }
  if (typeof value === "boolean") {
    return value;
  }
  if (typeof value === "function") {
    return Boolean(await value(file));
  }
  if (!value || typeof value !== "object") {
    return Boolean(value);
  }
  const expression = value as { value?: unknown };
  if (typeof expression.value !== "string") {
    return false;
  }
  const names = Object.keys(variables);
  const evaluate = new Function(
    ...names,
    "file",
    `return (${expression.value});`
  ) as (...args: unknown[]) => unknown;
  const result = evaluate(...Object.values(variables), file);
  return Boolean(
    typeof result === "function" ? await result(file) : await result
  );
}

function escapeRegExp(value: string): string {
  return value.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
}
