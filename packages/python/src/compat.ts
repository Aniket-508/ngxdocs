import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

import { stringify } from "yaml";

export interface ModuleInterface {
  name: string;
  path: string;
  description: string | null;
  docstring: DocstringSection[] | null;
  modules: Record<string, ModuleInterface>;
  attributes: AttributeInterface[];
  classes: Record<string, ClassInterface>;
  functions: Record<string, FunctionInterface>;
  version?: string;
}

export interface ClassInterface {
  name: string;
  path: string;
  description: string | null;
  docstring: DocstringSection[] | null;
  parameters: ParameterInterface[];
  attributes: AttributeInterface[];
  functions: Record<string, FunctionInterface>;
  source: string;
  inherited_members: Record<string, { kind: string; path: string }[]>;
}

export interface FunctionInterface {
  name: string;
  path: string;
  signature: string;
  description: string | null;
  docstring: DocstringSection[];
  parameters: ParameterInterface[];
  returns: ReturnInterface;
  source: string;
}

export interface AttributeInterface {
  name: string;
  annotation: string | null;
  description: DocstringSection[] | null;
  value: string | null;
}

export type DocstringSection =
  | { kind: "text"; value: string }
  | { kind: "code"; value: string; title?: string }
  | {
      kind: "admonition";
      value: { annotation: string; description: string };
      title: string;
    }
  | { kind: "examples"; value: [string, string][] }
  | { kind: string; value: unknown; title?: string };

export interface ParameterInterface {
  name: string;
  annotation: string | null;
  description: string | DocstringSection[] | null;
  value?: string | null;
}

export interface ReturnInterface {
  name: string;
  annotation: string | null;
  description: string | null;
}

export interface OutputFile {
  path: string;
  frontmatter: Record<string, unknown>;
  content: string;
}

export interface ConvertOptions {
  baseUrl?: string;
}

export function convert(
  module: ModuleInterface,
  options: ConvertOptions = {}
): OutputFile[] {
  const files: OutputFile[] = [];
  const content: string[] = [];
  const tabs: string[] = [];
  const tabContents: string[] = [];

  if (module.description) {
    content.push(encodeText(module.description));
  }
  for (const attribute of module.attributes) {
    content.push(convertAttribute(attribute));
  }

  if (Object.keys(module.classes).length > 0) {
    tabs.push("Class");
    const lines: string[] = [];
    for (const value of Object.values(module.classes)) {
      files.push(...convertClass(value));
      lines.push(
        element("Card", { href: getHref(value, options), title: value.name })
      );
    }
    tabContents.push(element("Cards", undefined, lines.join("\n")));
  }

  if (Object.keys(module.functions).length > 0) {
    tabs.push("Functions");
    tabContents.push(
      Object.values(module.functions).map(convertFunction).join("\n")
    );
  }

  if (Object.keys(module.modules).length > 0) {
    tabs.push("Modules");
    const lines: string[] = [];
    for (const value of Object.values(module.modules)) {
      files.push(...convert(value, options));
      lines.push(
        element("Card", { href: getHref(value, options), title: value.name })
      );
    }
    tabContents.push(element("Cards", undefined, lines.join("\n")));
  }

  if (tabs.length > 0) {
    content.push(
      element(
        "Tabs",
        { items: tabs },
        tabContents
          .map((value, index) => element("Tab", { value: tabs[index] }, value))
          .join("\n")
      )
    );
  }

  files.push({
    content: content.join("\n\n"),
    frontmatter: { title: module.name },
    path: [...module.path.split("."), "index.mdx"].join("/"),
  });
  return files;
}

export interface WriteOptions {
  outDir?: string;
}

export async function write(
  output: OutputFile[],
  options: WriteOptions = {}
): Promise<void> {
  await Promise.all(
    output.map(async (file) => {
      const filePath = resolve(
        options.outDir ?? "./",
        file.path.split("/").slice(1).join("/")
      );
      await mkdir(dirname(filePath), { recursive: true });
      await writeFile(
        filePath,
        Object.keys(file.frontmatter).length > 0
          ? `${frontmatter(file.frontmatter)}\n\n${file.content}`
          : file.content
      );
    })
  );
}

export function frontmatter(value: unknown): string {
  return `---\n${stringify(value, { compat: "yaml-1.1", singleQuote: true }).trim()}\n---`;
}

function convertClass(value: ClassInterface): OutputFile[] {
  const content: string[] = [];
  if (value.description) {
    content.push(encodeText(value.description));
  }
  if (value.attributes.length > 0) {
    content.push(heading(2, "Attributes"));
  }
  for (const attribute of value.attributes) {
    content.push(convertAttribute(attribute));
  }
  if (Object.keys(value.functions).length > 0) {
    content.push(heading(2, "Functions"));
    for (const fn of Object.values(value.functions)) {
      content.push(convertFunction(fn));
    }
  }
  return [
    {
      content: content.join("\n\n"),
      frontmatter: { title: value.name },
      path: `${value.path.replaceAll(".", "/")}.mdx`,
    },
  ];
}

function convertFunction(value: FunctionInterface): string {
  return element(
    "PyFunction",
    { name: value.name, type: value.signature },
    [
      value.description ? encodeText(value.description) : null,
      convertDoc(value.docstring ?? []),
      value.source.length > 0
        ? element("PySourceCode", undefined, codeblock("python", value.source))
        : null,
      value.parameters.length > 0
        ? element(
            "div",
            undefined,
            value.parameters.map(convertParameter).join("\n")
          )
        : null,
      element(
        "PyFunctionReturn",
        { type: value.returns.annotation },
        value.returns.description ? encodeText(value.returns.description) : ""
      ),
    ]
      .filter(Boolean)
      .join("\n\n")
  );
}

function convertParameter(value: ParameterInterface): string {
  const content = value.description
    ? (typeof value.description === "string"
      ? value.description
      : convertDoc(value.description))
    : "";
  return element(
    "PyParameter",
    { name: value.name, type: value.annotation, value: value.value },
    content
  );
}

function convertAttribute(value: AttributeInterface): string {
  return element(
    "PyAttribute",
    { name: value.name, type: value.annotation, value: value.value },
    value.description ? convertDoc(value.description) : ""
  );
}

function convertDoc(sections: DocstringSection[]): string {
  const lines: string[] = [];
  for (const section of sections) {
    if (section.kind === "text") {
      lines.push(encodeText(section.value as string));
    }
    if (section.kind === "admonition") {
      const value = section.value as {
        annotation: string;
        description: string;
      };
      lines.push(
        element(
          "Callout",
          { title: section.title, type: value.annotation },
          encodeText(value.description)
        )
      );
    }
  }
  return lines.join("\n\n");
}

function heading(depth: number, content: string): string {
  return `${"#".repeat(depth)} ${content}`;
}

function codeblock(meta: string, code: string): string {
  const delimiter = "```";
  return `${delimiter}${meta}\n${code.replaceAll(delimiter, `\\${delimiter}`)}\n${delimiter}`;
}

function element(
  name: string,
  props: Record<string, unknown> = {},
  children?: string
): string {
  const attributes = Object.entries(props).map(
    ([key, value]) => `${key}={${JSON.stringify(value)}}`
  );
  if (children) {
    return `<${name} ${attributes.join(" ")}>\n\n${children}\n\n</${name}>`;
  }
  return `<${name} ${attributes.join(" ")} />`;
}

function getHref(
  value: ModuleInterface | FunctionInterface | ClassInterface,
  options: ConvertOptions
): string {
  return `/${[...(options.baseUrl ?? "/").split("/"), ...value.path.split(".")]
    .filter(Boolean)
    .join("/")}`;
}

function encodeText(value: string): string {
  return value
    .replaceAll("<", String.raw`\<`)
    .replaceAll("{", String.raw`\{`)
    .replaceAll("}", String.raw`\}`);
}
