import ts from "typescript";

export type TypeNode =
  | ObjectNode
  | EnumNode
  | StringNode
  | BigIntNode
  | NumberNode
  | BooleanNode
  | ArrayNode
  | UnionNode
  | IntersectionNode
  | LiteralNode
  | NullNode
  | UndefinedNode
  | DateNode
  | UnknownNode
  | NeverNode;

interface BaseNode {
  displayName?: string;
}
export interface ObjectNode extends BaseNode {
  type: "object";
  properties: { name: string; type: TypeNode; required: boolean }[];
}
export interface EnumNode extends BaseNode {
  type: "enum";
  members: { label: string; value: unknown }[];
}
export interface StringNode extends BaseNode {
  type: "string";
}
export interface BigIntNode extends BaseNode {
  type: "bigint";
}
export interface NumberNode extends BaseNode {
  type: "number";
}
export interface BooleanNode extends BaseNode {
  type: "boolean";
}
export interface ArrayNode extends BaseNode {
  type: "array";
  elementType: TypeNode;
}
export interface UnionNode extends BaseNode {
  type: "union";
  types: TypeNode[];
}
export interface IntersectionNode extends BaseNode {
  type: "intersection";
  members: TypeNode[];
  intersection: TypeNode;
}
export interface LiteralNode extends BaseNode {
  type: "literal";
  value: string | number | boolean | bigint;
}
export interface NullNode extends BaseNode {
  type: "null";
}
export interface UndefinedNode extends BaseNode {
  type: "undefined";
}
export interface DateNode extends BaseNode {
  type: "date";
}
export interface UnknownNode extends BaseNode {
  type: "unknown";
}
export interface NeverNode extends BaseNode {
  type: "never";
}

export interface CreateTypeTreeOptions {
  fileName?: string;
  compilerOptions?: ts.CompilerOptions;
}

export function createTypeTree(
  source: string,
  exportName: string,
  options: CreateTypeTreeOptions = {}
): TypeNode {
  const fileName = options.fileName ?? "story.ts";
  const compilerOptions: ts.CompilerOptions = {
    module: ts.ModuleKind.ESNext,
    strict: true,
    target: ts.ScriptTarget.ESNext,
    ...options.compilerOptions,
  };
  const host = ts.createCompilerHost(compilerOptions, true);
  const originalGetSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (
    requested,
    languageVersion,
    onError,
    shouldCreateNewSourceFile
  ) =>
    requested === fileName
      ? ts.createSourceFile(fileName, source, languageVersion, true)
      : originalGetSourceFile(
          requested,
          languageVersion,
          onError,
          shouldCreateNewSourceFile
        );
  host.readFile = (requested) =>
    requested === fileName ? source : ts.sys.readFile(requested);
  host.fileExists = (requested) =>
    requested === fileName || ts.sys.fileExists(requested);
  const program = ts.createProgram([fileName], compilerOptions, host);
  const checker = program.getTypeChecker();
  const sourceFile = program.getSourceFile(fileName);
  const moduleSymbol = sourceFile
    ? checker.getSymbolAtLocation(sourceFile)
    : undefined;
  if (!sourceFile || !moduleSymbol) {
    throw new Error(`Unable to create a TypeScript source for ${fileName}.`);
  }
  const symbol = checker
    .getExportsOfModule(moduleSymbol)
    .find((entry) => entry.name === exportName);
  if (!symbol) {
    throw new Error(`Export ${exportName} was not found in ${fileName}.`);
  }
  const declaration = symbol.declarations?.[0] ?? sourceFile;
  const type =
    symbol.flags &
    (ts.SymbolFlags.Interface | ts.SymbolFlags.TypeAlias | ts.SymbolFlags.Class)
      ? checker.getDeclaredTypeOfSymbol(symbol)
      : checker.getTypeOfSymbolAtLocation(symbol, declaration);
  return typeToNode(type, checker, declaration, new Map());
}

function typeToNode(
  type: ts.Type,
  checker: ts.TypeChecker,
  location: ts.Node,
  cache: Map<ts.Type, TypeNode>
): TypeNode {
  const cached = cache.get(type);
  if (cached) {
    return cached;
  }
  if (type.flags & ts.TypeFlags.String) {
    return { type: "string" };
  }
  if (type.flags & ts.TypeFlags.Number) {
    return { type: "number" };
  }
  if (type.flags & ts.TypeFlags.Boolean) {
    return { type: "boolean" };
  }
  if (type.flags & ts.TypeFlags.BigInt) {
    return { type: "bigint" };
  }
  if (type.flags & ts.TypeFlags.Null) {
    return { type: "null" };
  }
  if (type.flags & ts.TypeFlags.Undefined) {
    return { type: "undefined" };
  }
  if (type.flags & ts.TypeFlags.Unknown || type.flags & ts.TypeFlags.Any) {
    return { type: "unknown" };
  }
  if (type.flags & ts.TypeFlags.Never) {
    return { type: "never" };
  }
  if (type.isStringLiteral()) {
    return { type: "literal", value: type.value };
  }
  if (type.isNumberLiteral()) {
    return { type: "literal", value: type.value };
  }
  if (type.flags & ts.TypeFlags.BooleanLiteral) {
    return { type: "literal", value: checker.typeToString(type) === "true" };
  }
  if (type.isUnion()) {
    const result: UnionNode = { type: "union", types: [] };
    cache.set(type, result);
    result.types = type.types.map((member) =>
      typeToNode(member, checker, location, cache)
    );
    return unwrapUnion(result);
  }
  if (type.isIntersection()) {
    const result: IntersectionNode = {
      intersection: { type: "never" },
      members: [],
      type: "intersection",
    };
    cache.set(type, result);
    result.members = type.types.map((member) =>
      typeToNode(member, checker, location, cache)
    );
    result.intersection = mergeObjectNodes(result.members);
    return result;
  }
  if (checker.isArrayType(type) || checker.isTupleType(type)) {
    const arguments_ = checker.getTypeArguments(type as ts.TypeReference);
    const members = arguments_.map((member) =>
      typeToNode(member, checker, location, cache)
    );
    return {
      elementType:
        members.length === 1
          ? members[0]
          : unwrapUnion({ type: "union", types: members }),
      type: "array",
    };
  }
  if (checker.typeToString(type) === "Date") {
    return { type: "date" };
  }
  if (type.flags & ts.TypeFlags.EnumLike) {
    return {
      members: type.isUnion()
        ? type.types.map((member) => ({
            label: checker.typeToString(member),
            value: literalValue(member, checker),
          }))
        : [],
      type: "enum",
    };
  }
  if (type.flags & ts.TypeFlags.Object) {
    const result: ObjectNode = {
      displayName: type.symbol?.name,
      properties: [],
      type: "object",
    };
    cache.set(type, result);
    result.properties = checker
      .getPropertiesOfType(type)
      .filter((property) => !property.name.startsWith("#"))
      .map((property) => {
        const declaration =
          property.valueDeclaration ?? property.declarations?.[0] ?? location;
        let child = typeToNode(
          checker.getTypeOfSymbolAtLocation(property, declaration),
          checker,
          declaration,
          cache
        );
        if (child.type === "union") {
          child = unwrapUnion({
            ...child,
            types: child.types.filter((member) => member.type !== "undefined"),
          });
        }
        return {
          name: property.name,
          required: (property.flags & ts.SymbolFlags.Optional) === 0,
          type: child,
        };
      })
      .filter((property) => property.type.type !== "never");
    return result;
  }
  return { displayName: checker.typeToString(type), type: "never" };
}

function literalValue(type: ts.Type, checker: ts.TypeChecker): unknown {
  if (type.isStringLiteral() || type.isNumberLiteral()) {
    return type.value;
  }
  return checker.typeToString(type);
}

function mergeObjectNodes(nodes: TypeNode[]): TypeNode {
  const objects = nodes.filter(
    (node): node is ObjectNode => node.type === "object"
  );
  if (objects.length !== nodes.length) {
    return { type: "never" };
  }
  return {
    properties: objects.flatMap((node) => node.properties),
    type: "object",
  };
}

export function unwrapUnion(union: UnionNode): TypeNode {
  const types = union.types.filter((member) => member.type !== "never");
  if (types.some((member) => member.type === "unknown")) {
    return { type: "unknown" };
  }
  if (types.length === 0) {
    return { type: "never" };
  }
  if (types.length === 1) {
    return types[0];
  }
  const literalTypes = types.filter(
    (member): member is LiteralNode => member.type === "literal"
  );
  if (literalTypes.length === types.length) {
    return {
      members: literalTypes.map((member) => ({
        label: String(member.value),
        value: member.value,
      })),
      type: "enum",
    };
  }
  return { ...union, types };
}

export function validateTypeNode(node: TypeNode, value: unknown): boolean {
  switch (node.type) {
    case "string": {
      return typeof value === "string";
    }
    case "number": {
      return typeof value === "number" && Number.isFinite(value);
    }
    case "bigint": {
      return typeof value === "bigint";
    }
    case "boolean": {
      return typeof value === "boolean";
    }
    case "null": {
      return value === null;
    }
    case "undefined": {
      return value === undefined;
    }
    case "date": {
      return (
        value instanceof Date ||
        (typeof value === "string" && !Number.isNaN(Date.parse(value)))
      );
    }
    case "unknown": {
      return true;
    }
    case "never": {
      return false;
    }
    case "literal": {
      return value === node.value;
    }
    case "enum": {
      return node.members.some((member) => member.value === value);
    }
    case "array": {
      return (
        Array.isArray(value) &&
        value.every((item) => validateTypeNode(node.elementType, item))
      );
    }
    case "union": {
      return node.types.some((member) => validateTypeNode(member, value));
    }
    case "intersection": {
      return node.members.every((member) => validateTypeNode(member, value));
    }
    case "object": {
      return (
        typeof value === "object" &&
        value !== null &&
        node.properties.every((property) =>
          property.required
            ? property.name in value &&
              validateTypeNode(
                property.type,
                (value as Record<string, unknown>)[property.name]
              )
            : !(property.name in value) ||
              validateTypeNode(
                property.type,
                (value as Record<string, unknown>)[property.name]
              )
        )
      );
    }
  }
}

export function sampleTypeNode(node: TypeNode): unknown {
  switch (node.type) {
    case "string": {
      return "text";
    }
    case "number": {
      return 0;
    }
    case "bigint": {
      return 0n;
    }
    case "boolean": {
      return false;
    }
    case "null": {
      return null;
    }
    case "undefined": {
      return undefined;
    }
    case "date": {
      return "1980-01-01T00:00:00.000Z";
    }
    case "literal": {
      return node.value;
    }
    case "enum": {
      return node.members[0]?.value;
    }
    case "array": {
      return [];
    }
    case "union": {
      return sampleTypeNode(node.types[0] ?? { type: "unknown" });
    }
    case "intersection": {
      return sampleTypeNode(node.intersection);
    }
    case "object": {
      return Object.fromEntries(
        node.properties
          .filter((property) => property.required)
          .map((property) => [property.name, sampleTypeNode(property.type)])
      );
    }
    case "unknown":
    case "never": {
      return undefined;
    }
  }
}

export function stringifyTypeNode(node: TypeNode): string {
  switch (node.type) {
    case "object": {
      return `{ ${node.properties.map((property) => `${property.name}${property.required ? "" : "?"}: ${stringifyTypeNode(property.type)}`).join("; ")} }`;
    }
    case "enum": {
      return node.members
        .map((member) => JSON.stringify(member.value))
        .join(" | ");
    }
    case "array": {
      return `${stringifyTypeNode(node.elementType)}[]`;
    }
    case "union": {
      return node.types.map(stringifyTypeNode).join(" | ");
    }
    case "intersection": {
      return node.members.map(stringifyTypeNode).join(" & ");
    }
    case "literal": {
      return typeof node.value === "bigint"
        ? `${node.value}n`
        : JSON.stringify(node.value);
    }
    default: {
      return node.type;
    }
  }
}
