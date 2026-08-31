import { existsSync } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";

import type {
  ExportedDeclarations,
  Node,
  Project,
  Symbol as TsSymbol,
  Type,
} from "ts-morph";

import { generateHash } from "../cache/index.js";
import type { Cache } from "../cache/index.js";
import { getTypeTableOutput } from "./type-table.js";
import type {
  BaseTypeTableProps,
  GenerateTypeTableOptions,
} from "./type-table.js";
const packageVersion = "0.1.0";
import type { TypeSimplifierOptions } from "./get-simple-form.js";

export interface GeneratedDoc {
  /**
   * Unique ID generated from file name & export declaration.
   */
  id: string;
  name: string;
  description?: string;
  kind?:
    | "class"
    | "interface"
    | "type"
    | "function"
    | "variable"
    | "enum"
    | "unknown";
  type?: string;
  entries: DocEntry[];
}

export interface DocEntry {
  name: string;
  description: string;
  type: string;
  typeHref?: string;
  simplifiedType: string;
  simplified?: SimplifiedTypeNode;
  defaultValue?: string;

  tags: RawTag[];
  required: boolean;
  deprecated: boolean;
  readonly?: boolean;
}

export interface SimplifiedTypeNode {
  kind:
    | "any"
    | "unknown"
    | "never"
    | "string"
    | "number"
    | "boolean"
    | "bigint"
    | "null"
    | "undefined"
    | "literal"
    | "union"
    | "intersection"
    | "tuple"
    | "array"
    | "function"
    | "object"
    | "reference";
  text: string;
  children?: SimplifiedTypeNode[];
  properties?: {
    name: string;
    required: boolean;
    type: SimplifiedTypeNode;
  }[];
  circular?: boolean;
}

export interface RawTag {
  name: string;
  text: string;
}

interface EntryContext extends GenerateOptions {
  program: Project;
  type: Type;
  declaration: ExportedDeclarations;
}

type Transformer = (
  this: EntryContext,
  entry: DocEntry,
  propertyType: Type,
  propertySymbol: TsSymbol
) => void;

export interface GenerateOptions {
  /**
   * Allow fields with `@internal` tag
   *
   * @defaultValue false
   */
  allowInternal?: boolean;

  /**
   * Modify output property entry
   */
  transform?: Transformer;

  typeSimplifier?: TypeSimplifierOptions;
}

export type Generator = ReturnType<typeof createGenerator>;

export interface GeneratorOptions extends TypescriptConfig {
  /**
   * Cache results, note that some options are not marked as dependency.
   *
   * @defaultValue false
   */
  cache?: Cache | false;

  project?: Project;
}

export interface TypescriptConfig {
  tsconfigPath?: string;
}

export async function createProject(
  options: TypescriptConfig = {}
): Promise<Project> {
  const { Project } = await import("ts-morph");
  const tsConfigFilePath =
    options.tsconfigPath ??
    (existsSync("./tsconfig.json")
      ? "./tsconfig.json"
      : (existsSync("./tsconfig.base.json")
        ? "./tsconfig.base.json"
        : undefined));
  return new Project({
    skipAddingFilesFromTsConfig: true,
    tsConfigFilePath,
  });
}

export function createGenerator(options: GeneratorOptions = {}) {
  const cache = options?.cache ? options.cache : null;
  let instance: Project | Promise<Project> | undefined = options?.project;

  function getProject() {
    if (instance) {
      return instance;
    }
    return (instance = createProject(options));
  }

  function getSourceFile(
    project: Project,
    filePath: string,
    fileContent: string
  ) {
    const ext = path.extname(filePath);
    const fileBase = filePath.slice(0, -ext.length);
    let i = 0;
    let sourceFile = project.getSourceFile(filePath);

    while (sourceFile && sourceFile.getFullText() !== fileContent) {
      filePath = `${fileBase}.${i++}${ext}`;
      sourceFile = project.getSourceFile(filePath);
    }

    if (sourceFile) {
      return sourceFile;
    }
    return project.createSourceFile(filePath, fileContent, { overwrite: true });
  }

  return {
    async generateDocumentation(
      file: {
        path: string;
        content?: string;
      },
      name?: string,
      options: GenerateOptions = {}
    ) {
      const fullPath = path.resolve(file.path);
      const content = file.content ?? (await fs.readFile(fullPath, "utf8"));
      let cacheKey: string | undefined;
      if (cache) {
        cacheKey = generateHash(
          `${file.path}:${name}:${content}:${packageVersion}`
        );
        const cached = (await cache.read(cacheKey)) as
          | GeneratedDoc[]
          | undefined;
        if (cached) {
          return cached;
        }
      }

      const project = await getProject();
      const sourceFile = getSourceFile(project, fullPath, content);
      const out: GeneratedDoc[] = [];

      for (const [k, d] of sourceFile.getExportedDeclarations()) {
        if (d.length === 0 || (name && name !== k)) {
          continue;
        }

        if (d.length > 1) {
          console.warn(
            `export ${k} should not have more than one type declaration.`
          );
        }

        const declaration = d[0];
        const entryContext: EntryContext = {
          ...options,
          declaration,
          program: project,
          type: declaration.getType(),
        };
        out.push(
          await generate(
            encodeURI(`${path.basename(file.path)}-${name}`),
            k,
            entryContext
          )
        );
      }

      if (cache && cacheKey) {
        await cache.write(cacheKey, out);
      }
      return out;
    },
    generateTypeTable(
      props: BaseTypeTableProps,
      options?: GenerateTypeTableOptions
    ) {
      return getTypeTableOutput(this, props, options);
    },
  };
}

async function generate(
  id: string,
  name: string,
  entryContext: EntryContext
): Promise<GeneratedDoc> {
  const { ts } = await import("ts-morph");
  const { declaration, program } = entryContext;

  const comment = declaration
    .getSymbol()
    ?.compilerSymbol.getDocumentationComment(
      program.getTypeChecker().compilerObject
    );
  const entries: DocEntry[] = [];
  for (const prop of declaration.getType().getProperties()) {
    const out = await getDocEntry(prop, entryContext);
    if (out) {
      entries.push(out);
    }
  }

  return {
    description: comment ? ts.displayPartsToString(comment) : undefined,
    entries,
    id,
    kind: declarationKind(declaration),
    name,
    type: declaration
      .getType()
      .getText(declaration, ts.TypeFormatFlags.NoTruncation),
  };
}

async function getDocEntry(
  prop: TsSymbol,
  context: EntryContext
): Promise<DocEntry | undefined> {
  const { ts } = await import("ts-morph");
  const { getSimpleForm } = await import("./get-simple-form.js");
  const { transform, allowInternal = false, program } = context;
  if (context.type.isClass() && prop.getName().startsWith("#")) {
    return;
  }

  const subType = prop.getTypeAtLocation(context.declaration);
  const isOptional = prop.isOptional();
  const tags: RawTag[] = [];

  for (const tag of prop.getJsDocTags()) {
    if (!allowInternal && tag.getName() === "internal") {
      return;
    }

    tags.push({
      name: tag.getName(),
      text: ts.displayPartsToString(tag.getText()),
    });
  }

  const entry: DocEntry = {
    deprecated: false,
    description: ts.displayPartsToString(
      prop.compilerSymbol.getDocumentationComment(
        program.getTypeChecker().compilerObject
      )
    ),
    name: prop.getName(),
    readonly: prop
      .getDeclarations()
      .some((item) =>
        Boolean(
          ts.getCombinedModifierFlags(
            item.compilerNode as import("typescript").Declaration
          ) & ts.ModifierFlags.Readonly
        )
      ),
    required: !isOptional,
    simplified: getSimplifiedTypeNode(subType, context.declaration),
    simplifiedType: getSimpleForm(
      subType,
      program.getTypeChecker(),
      context.declaration,
      {
        ...context.typeSimplifier,
        noUndefined: isOptional,
      }
    ),
    tags,
    type: subType.getText(
      context.declaration,
      ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope |
        ts.TypeFormatFlags.NoTruncation
    ),
  };

  for (const tag of tags) {
    switch (tag.name) {
      case "ngxdocsType": {
        // Replace the full type with @ngxdocsType.
        const match = /`(?<name>.+)`$/.exec(tag.text)?.[1];
        if (match) {
          entry.type = match;
        }
        break;
      }
      case "remarks": {
        // Replace simplified type with @remarks
        const match = /^`(?<name>.+)`/.exec(tag.text)?.[1];
        if (match) {
          entry.simplifiedType = match;
        }
        break;
      }
      case "ngxdocsHref": {
        // Add anchor to output property type
        const content = tag.text.trim();
        if (content.length > 0) {
          entry.typeHref = content;
        }
        break;
      }
      case "deprecated": {
        entry.deprecated = true;
        break;
      }
      case "default":
      case "defaultValue": {
        entry.defaultValue = tag.text;
        break;
      }
    }
  }

  transform?.call(context, entry, subType, prop);

  return entry;
}

function declarationKind(
  declaration: ExportedDeclarations
): GeneratedDoc["kind"] {
  const kind = declaration.getKindName();
  if (kind === "ClassDeclaration") {
    return "class";
  }
  if (kind === "InterfaceDeclaration") {
    return "interface";
  }
  if (kind === "TypeAliasDeclaration") {
    return "type";
  }
  if (kind === "FunctionDeclaration") {
    return "function";
  }
  if (kind === "VariableDeclaration") {
    return "variable";
  }
  if (kind === "EnumDeclaration") {
    return "enum";
  }
  return "unknown";
}

function getSimplifiedTypeNode(
  type: Type,
  location: Node,
  depth = 0,
  seen = new Set<Type>()
): SimplifiedTypeNode {
  const text = type.getText(location);
  if (depth > 8 || seen.has(type)) {
    return { circular: seen.has(type), kind: "reference", text };
  }
  if (type.isAny()) {
    return { kind: "any", text };
  }
  if (type.isUnknown()) {
    return { kind: "unknown", text };
  }
  if (type.isNever()) {
    return { kind: "never", text };
  }
  if (
    type.isStringLiteral() ||
    type.isNumberLiteral() ||
    type.isBooleanLiteral()
  ) {
    return { kind: "literal", text };
  }
  if (type.isString()) {
    return { kind: "string", text };
  }
  if (type.isNumber()) {
    return { kind: "number", text };
  }
  if (type.isBoolean()) {
    return { kind: "boolean", text };
  }
  if (type.isBigInt()) {
    return { kind: "bigint", text };
  }
  if (type.isNull()) {
    return { kind: "null", text };
  }
  if (type.isUndefined()) {
    return { kind: "undefined", text };
  }
  if (type.isUnion()) {
    return {
      children: type
        .getUnionTypes()
        .map((item) => getSimplifiedTypeNode(item, location, depth + 1, seen)),
      kind: "union",
      text,
    };
  }
  if (type.isIntersection()) {
    return {
      children: type
        .getIntersectionTypes()
        .map((item) => getSimplifiedTypeNode(item, location, depth + 1, seen)),
      kind: "intersection",
      text,
    };
  }
  if (type.isTuple()) {
    return {
      children: type
        .getTupleElements()
        .map((item) => getSimplifiedTypeNode(item, location, depth + 1, seen)),
      kind: "tuple",
      text,
    };
  }
  if (type.isArray() || type.isReadonlyArray()) {
    const element = type.getArrayElementType();
    return {
      children: element
        ? [getSimplifiedTypeNode(element, location, depth + 1, seen)]
        : [],
      kind: "array",
      text,
    };
  }
  if (type.getCallSignatures().length > 0) {
    return { kind: "function", text };
  }
  if (type.isObject()) {
    seen.add(type);
    const properties = type.getProperties().map((property) => ({
      name: property.getName(),
      required: !property.isOptional(),
      type: getSimplifiedTypeNode(
        property.getTypeAtLocation(location),
        location,
        depth + 1,
        seen
      ),
    }));
    seen.delete(type);
    return { kind: "object", properties, text };
  }
  return { kind: "reference", text };
}
