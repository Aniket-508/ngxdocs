import { Component, computed, input } from "@angular/core";

export type JsonSchemaType =
  | "null"
  | "boolean"
  | "object"
  | "array"
  | "number"
  | "string"
  | "integer";

export interface JsonSchema {
  $ref?: string;
  $defs?: Record<string, JsonSchema>;
  definitions?: Record<string, JsonSchema>;
  title?: string;
  description?: string;
  type?: JsonSchemaType | JsonSchemaType[];
  format?: string;
  properties?: Record<string, JsonSchema>;
  patternProperties?: Record<string, JsonSchema>;
  additionalProperties?: boolean | JsonSchema;
  required?: string[];
  items?: JsonSchema | JsonSchema[];
  enum?: unknown[];
  const?: unknown;
  default?: unknown;
  examples?: unknown[];
  example?: unknown;
  allOf?: JsonSchema[];
  anyOf?: JsonSchema[];
  oneOf?: JsonSchema[];
  nullable?: boolean;
  deprecated?: boolean;
  readOnly?: boolean;
  writeOnly?: boolean;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  multipleOf?: number;
  minItems?: number;
  maxItems?: number;
  uniqueItems?: boolean;
  minProperties?: number;
  maxProperties?: number;
  not?: JsonSchema;
  if?: JsonSchema;
  then?: JsonSchema;
  else?: JsonSchema;
}

export interface SchemaValidationIssue {
  readonly path: string;
  readonly keyword: string;
  readonly message: string;
}

export interface SchemaField {
  path: string;
  name: string;
  type: string;
  required: boolean;
  depth: number;
  description?: string;
  deprecated?: boolean;
  constraints: string[];
}

export interface CodeUsageGenerator<Data = unknown, Context = unknown> {
  lang: string;
  label?: string;
  generate(data: Data, context: Context): string;
}

export interface CodeUsageGeneratorRegistry<Data = unknown, Context = unknown> {
  add(id: string, generator: CodeUsageGenerator<Data, Context>): void;
  get(id: string): CodeUsageGenerator<Data, Context> | undefined;
  remove(id: string): boolean;
  entries(): ReadonlyMap<string, CodeUsageGenerator<Data, Context>>;
}

export function createCodeUsageGeneratorRegistry<Data, Context>(
  inherit?: CodeUsageGeneratorRegistry<Data, Context>
): CodeUsageGeneratorRegistry<Data, Context> {
  const generators = new Map(inherit?.entries());
  return {
    add: (id, generator) => generators.set(id, generator),
    entries: () => new Map(generators),
    get: (id) => generators.get(id),
    remove: (id) => generators.delete(id),
  };
}

export function idToTitle(value: string): string {
  return value
    .replaceAll(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replaceAll(/[-_.]+/g, " ")
    .replaceAll(/\b\w/g, (letter) => letter.toUpperCase())
    .trim();
}

export function resolveJsonPointer(
  document: unknown,
  pointer: string
): unknown {
  if (pointer === "#" || pointer === "") {
    return document;
  }
  if (!pointer.startsWith("#/")) {
    throw new Error(`Only local JSON pointers are supported: ${pointer}`);
  }
  return pointer
    .slice(2)
    .split("/")
    .map((part) => part.replaceAll(/~1/g, "/").replaceAll(/~0/g, "~"))
    .reduce<unknown>((value, key) => {
      if (!value || typeof value !== "object" || !(key in value)) {
        throw new Error(`JSON pointer does not exist: ${pointer}`);
      }
      return (value as Record<string, unknown>)[key];
    }, document);
}

export function dereferenceSchema(
  schema: JsonSchema,
  document: JsonSchema = schema,
  activeRefs = new Set<string>()
): JsonSchema {
  if (schema.$ref) {
    if (activeRefs.has(schema.$ref)) {
      return { ...schema };
    }
    const target = resolveJsonPointer(document, schema.$ref);
    if (!target || typeof target !== "object") {
      throw new Error(`Reference is not a schema: ${schema.$ref}`);
    }
    const nextRefs = new Set(activeRefs).add(schema.$ref);
    return dereferenceSchema(
      { ...(target as JsonSchema), ...schema, $ref: undefined },
      document,
      nextRefs
    );
  }

  const mapped: JsonSchema = { ...schema };
  if (schema.properties) {
    mapped.properties = Object.fromEntries(
      Object.entries(schema.properties).map(([key, value]) => [
        key,
        dereferenceSchema(value, document, new Set(activeRefs)),
      ])
    );
  }
  if (schema.items && !Array.isArray(schema.items)) {
    mapped.items = dereferenceSchema(
      schema.items,
      document,
      new Set(activeRefs)
    );
  }
  for (const key of ["allOf", "anyOf", "oneOf"] as const) {
    if (schema[key]) {
      mapped[key] = schema[key].map((item) =>
        dereferenceSchema(item, document, new Set(activeRefs))
      );
    }
  }
  return mapped;
}

export function mergeSchema(schema: JsonSchema): JsonSchema {
  if (!schema.allOf?.length) {
    return schema;
  }
  return schema.allOf.map(mergeSchema).reduce<JsonSchema>(mergeSchemaPair, {
    ...schema,
    allOf: undefined,
  });
}

export function composeSchema(
  schema: JsonSchema,
  document: JsonSchema = schema
): JsonSchema {
  const resolved = mergeSchema(dereferenceSchema(schema, document));
  const variants = resolved.oneOf ?? resolved.anyOf;
  if (!variants?.length) {
    return resolved;
  }
  return mergeSchemaPair(
    { ...resolved, anyOf: undefined, oneOf: undefined },
    composeSchema(variants[0], document)
  );
}

export function validateSchemaValue(
  value: unknown,
  schema: JsonSchema,
  document: JsonSchema = schema,
  path = ""
): SchemaValidationIssue[] {
  const resolved = composeSchema(schema, document);
  const issues: SchemaValidationIssue[] = [];
  const add = (keyword: string, message: string) =>
    issues.push({ keyword, message, path });
  const types = Array.isArray(resolved.type)
    ? resolved.type
    : (resolved.type
      ? [resolved.type]
      : []);
  if (value === undefined) {
    return issues;
  }
  if (types.length && !types.some((type) => matchesType(value, type))) {
    add("type", `Expected ${types.join(" or ")}`);
    return issues;
  }
  if (resolved.enum && !resolved.enum.some((item) => Object.is(item, value))) {
    add("enum", "Value is not one of the allowed options");
  }
  if (resolved.const !== undefined && !Object.is(resolved.const, value)) {
    add("const", "Value does not match the required constant");
  }
  if (typeof value === "string") {
    if (resolved.minLength !== undefined && value.length < resolved.minLength) {
      add(
        "minLength",
        `Must contain at least ${resolved.minLength} characters`
      );
    }
    if (resolved.maxLength !== undefined && value.length > resolved.maxLength) {
      add("maxLength", `Must contain at most ${resolved.maxLength} characters`);
    }
    if (resolved.pattern && !new RegExp(resolved.pattern).test(value)) {
      add("pattern", `Must match ${resolved.pattern}`);
    }
  }
  if (typeof value === "number") {
    if (resolved.minimum !== undefined && value < resolved.minimum) {
      add("minimum", `Must be at least ${resolved.minimum}`);
    }
    if (resolved.maximum !== undefined && value > resolved.maximum) {
      add("maximum", `Must be at most ${resolved.maximum}`);
    }
    if (
      resolved.multipleOf !== undefined &&
      value % resolved.multipleOf !== 0
    ) {
      add("multipleOf", `Must be a multiple of ${resolved.multipleOf}`);
    }
  }
  if (Array.isArray(value)) {
    if (resolved.minItems !== undefined && value.length < resolved.minItems) {
      add("minItems", `Must contain at least ${resolved.minItems} items`);
    }
    if (resolved.maxItems !== undefined && value.length > resolved.maxItems) {
      add("maxItems", `Must contain at most ${resolved.maxItems} items`);
    }
    if (
      resolved.uniqueItems &&
      new Set(value.map((item) => JSON.stringify(item))).size !== value.length
    ) {
      add("uniqueItems", "Items must be unique");
    }
    const itemSchema = Array.isArray(resolved.items)
      ? undefined
      : resolved.items;
    if (itemSchema) {
      value.forEach((item, index) =>
        issues.push(
          ...validateSchemaValue(
            item,
            itemSchema,
            document,
            joinPath(path, String(index))
          )
        )
      );
    }
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    for (const name of resolved.required ?? []) {
      if (!(name in record)) {
        issues.push({
          keyword: "required",
          message: "Required value",
          path: joinPath(path, name),
        });
      }
    }
    for (const [name, property] of Object.entries(resolved.properties ?? {})) {
      if (name in record) {
        issues.push(
          ...validateSchemaValue(
            record[name],
            property,
            document,
            joinPath(path, name)
          )
        );
      }
    }
    const known = new Set(Object.keys(resolved.properties ?? {}));
    for (const [name, propertyValue] of Object.entries(record)) {
      if (known.has(name)) {
        continue;
      }
      if (resolved.additionalProperties === false) {
        issues.push({
          keyword: "additionalProperties",
          message: "Additional properties are not allowed",
          path: joinPath(path, name),
        });
      } else if (
        resolved.additionalProperties &&
        typeof resolved.additionalProperties === "object"
      ) {
        issues.push(
          ...validateSchemaValue(
            propertyValue,
            resolved.additionalProperties,
            document,
            joinPath(path, name)
          )
        );
      }
    }
  }
  if (
    resolved.not &&
    validateSchemaValue(value, resolved.not, document, path).length === 0
  ) {
    add("not", "Value matches a disallowed schema");
  }
  return issues;
}

export function sampleFromSchema(
  schema: JsonSchema,
  document: JsonSchema = schema
): unknown {
  const resolved = mergeSchema(dereferenceSchema(schema, document));
  if (resolved.example !== undefined) {
    return resolved.example;
  }
  if (resolved.examples?.length) {
    return resolved.examples[0];
  }
  if (resolved.default !== undefined) {
    return resolved.default;
  }
  if (resolved.const !== undefined) {
    return resolved.const;
  }
  if (resolved.enum?.length) {
    return resolved.enum[0];
  }
  const variant = resolved.oneOf?.[0] ?? resolved.anyOf?.[0];
  if (variant) {
    return sampleFromSchema(variant, document);
  }

  const type = Array.isArray(resolved.type)
    ? resolved.type.find((item) => item !== "null")
    : resolved.type;
  if (type === "object" || resolved.properties) {
    return Object.fromEntries(
      Object.entries(resolved.properties ?? {}).map(([key, value]) => [
        key,
        sampleFromSchema(value, document),
      ])
    );
  }
  if (type === "array") {
    const items = Array.isArray(resolved.items)
      ? resolved.items[0]
      : resolved.items;
    return items ? [sampleFromSchema(items, document)] : [];
  }
  if (type === "integer" || type === "number") {
    return resolved.minimum ?? 0;
  }
  if (type === "boolean") {
    return false;
  }
  if (type === "null") {
    return null;
  }
  if (resolved.format === "date") {
    return "2026-01-01";
  }
  if (resolved.format === "date-time") {
    return "2026-01-01T00:00:00.000Z";
  }
  if (resolved.format === "email") {
    return "user@example.com";
  }
  if (resolved.format === "uuid") {
    return "00000000-0000-4000-8000-000000000000";
  }
  return "string";
}

export function schemaToString(
  schema: JsonSchema,
  document: JsonSchema = schema
): string {
  return JSON.stringify(sampleFromSchema(schema, document), null, 2);
}

export function flattenSchema(
  schema: JsonSchema,
  document: JsonSchema = schema,
  prefix = "",
  depth = 0,
  parentRequired = new Set<string>()
): SchemaField[] {
  const resolved = mergeSchema(dereferenceSchema(schema, document));
  const required = new Set(resolved.required ?? []);
  const rows: SchemaField[] = [];
  for (const [name, property] of Object.entries(resolved.properties ?? {})) {
    const value = mergeSchema(property);
    const path = prefix ? `${prefix}.${name}` : name;
    const type = schemaType(value);
    rows.push({
      constraints: schemaConstraints(value),
      deprecated: value.deprecated,
      depth,
      description: value.description,
      name,
      path,
      required: required.has(name) || parentRequired.has(name),
      type,
    });
    if (value.properties || value.type === "object") {
      rows.push(...flattenSchema(value, document, path, depth + 1));
    }
  }
  return rows;
}

function schemaType(schema: JsonSchema): string {
  if (schema.oneOf) {
    return schema.oneOf.map(schemaType).join(" | ");
  }
  if (schema.anyOf) {
    return schema.anyOf.map(schemaType).join(" | ");
  }
  if (schema.enum) {
    return schema.enum.map(String).join(" | ");
  }
  const type = Array.isArray(schema.type)
    ? schema.type.join(" | ")
    : schema.type;
  return `${type ?? (schema.properties ? "object" : "unknown")}${schema.format ? ` (${schema.format})` : ""}`;
}

function schemaConstraints(schema: JsonSchema): string[] {
  const values: string[] = [];
  if (schema.minimum !== undefined) {
    values.push(`minimum ${schema.minimum}`);
  }
  if (schema.maximum !== undefined) {
    values.push(`maximum ${schema.maximum}`);
  }
  if (schema.minLength !== undefined) {
    values.push(`minimum length ${schema.minLength}`);
  }
  if (schema.maxLength !== undefined) {
    values.push(`maximum length ${schema.maxLength}`);
  }
  if (schema.pattern) {
    values.push(`pattern ${schema.pattern}`);
  }
  if (schema.readOnly) {
    values.push("read only");
  }
  if (schema.writeOnly) {
    values.push("write only");
  }
  return values;
}

function mergeSchemaPair(left: JsonSchema, right: JsonSchema): JsonSchema {
  return {
    ...left,
    ...right,
    $defs:
      left.$defs || right.$defs ? { ...left.$defs, ...right.$defs } : undefined,
    definitions:
      left.definitions || right.definitions
        ? { ...left.definitions, ...right.definitions }
        : undefined,
    patternProperties:
      left.patternProperties || right.patternProperties
        ? { ...left.patternProperties, ...right.patternProperties }
        : undefined,
    properties:
      left.properties || right.properties
        ? { ...left.properties, ...right.properties }
        : undefined,
    required:
      left.required || right.required
        ? [...new Set([...(left.required ?? []), ...(right.required ?? [])])]
        : undefined,
  };
}

function matchesType(value: unknown, type: JsonSchemaType): boolean {
  if (type === "null") {
    return value === null;
  }
  if (type === "array") {
    return Array.isArray(value);
  }
  if (type === "object") {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }
  if (type === "integer") {
    return Number.isInteger(value);
  }
  return typeof value === type;
}

function joinPath(base: string, name: string): string {
  return base ? `${base}.${name}` : name;
}

export {
  JsonSchemaForm,
  getSchemaFormFields,
  type JsonSchemaFormField,
} from "./schema-form";

@Component({
  host: { class: "ngxdocs-json-schema" },
  selector: "ngxdocs-json-schema",
  styles: `
    :host {
      display: block;
    }
    section {
      display: grid;
      gap: 1rem;
    }
    header > * {
      margin-block: 0.25rem;
    }
    header > p:first-child {
      color: var(--brand);
      font-weight: 700;
      font-size: 0.75rem;
      text-transform: uppercase;
    }
    .ngxdocs-schema-fields {
      display: grid;
      border: 1px solid var(--border);
      border-radius: 0.75rem;
      overflow: hidden;
    }
    article {
      padding: 0.9rem 1rem 0.9rem calc(1rem + var(--schema-depth) * 1.25rem);
      border-bottom: 1px solid var(--border);
    }
    article:last-child {
      border-bottom: 0;
    }
    article > div {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    article > p {
      margin-block: 0.35rem;
      color: var(--fg-muted);
    }
    strong {
      color: var(--brand);
      font-size: 0.65rem;
      text-transform: uppercase;
    }
    small {
      color: var(--fg-muted);
    }
    pre {
      overflow: auto;
      border: 1px solid var(--border);
      border-radius: 0.75rem;
      padding: 1rem;
      background: var(--bg-subtle);
    }
  `,
  template: `
    <section>
      <header>
        <p>JSON Schema</p>
        <h2>{{ title() || schema().title || "Schema" }}</h2>
        @if (schema().description) {
          <p>{{ schema().description }}</p>
        }
      </header>
      <div class="ngxdocs-schema-fields">
        @for (field of fields(); track field.path) {
          <article [style.--schema-depth]="field.depth">
            <div>
              <code>{{ field.name }}</code>
              @if (field.required) {
                <strong>required</strong>
              }
              @if (field.deprecated) {
                <strong>deprecated</strong>
              }
            </div>
            <code>{{ field.type }}</code>
            @if (field.description) {
              <p>{{ field.description }}</p>
            }
            @if (field.constraints.length) {
              <small>{{ field.constraints.join(" · ") }}</small>
            }
          </article>
        } @empty {
          <p>No object properties.</p>
        }
      </div>
      <h3>Example</h3>
      <pre><code>{{ sampleText() }}</code></pre>
    </section>
  `,
})
export class JsonSchemaView {
  readonly schema = input.required<JsonSchema>();
  readonly document = input<JsonSchema>();
  readonly title = input<string>();
  readonly fields = computed(() =>
    flattenSchema(this.schema(), this.document() ?? this.schema())
  );
  readonly sample = computed(() =>
    sampleFromSchema(this.schema(), this.document() ?? this.schema())
  );
  readonly sampleText = computed(() => JSON.stringify(this.sample(), null, 2));
}
