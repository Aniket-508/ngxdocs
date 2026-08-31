import { Component, computed, input, signal } from "@angular/core";
import {
  GraphQLSchema,
  buildClientSchema,
  buildSchema,
  getIntrospectionQuery,
  getNamedType,
  isEnumType,
  isInputObjectType,
  isInterfaceType,
  isListType,
  isNonNullType,
  isObjectType,
  isScalarType,
  isSpecifiedScalarType,
  isUnionType,
  printSchema,
  printType,
} from "graphql";
import type {
  GraphQLField,
  GraphQLInputType,
  GraphQLNamedType,
  GraphQLOutputType,
  IntrospectionQuery,
} from "graphql";
import { createSource } from "ngxdocs-core";
import type {
  DocsContentFile,
  DocsFrontmatter,
  DocsSource,
} from "ngxdocs-core";

export type GraphQlOperationKind = "query" | "mutation" | "subscription";
export type GraphQlTypeKind =
  | "object"
  | "input"
  | "enum"
  | "interface"
  | "union"
  | "scalar";
export type OperationKind = GraphQlOperationKind;
export type NamedTypeKind = GraphQlTypeKind;

export interface GraphQlArgumentEntry {
  name: string;
  type: string;
  description?: string;
  defaultValue?: unknown;
  required: boolean;
}

export interface GraphQlOperationEntry {
  kind: GraphQlOperationKind;
  name: string;
  description?: string;
  returnType: string;
  deprecatedReason?: string;
  arguments: GraphQlArgumentEntry[];
  document: string;
  variables: Record<string, unknown>;
}

export type GraphQlSchemaInput =
  | string
  | readonly string[]
  | GraphQLSchema
  | IntrospectionQuery
  | { data: IntrospectionQuery };

export interface GraphQlOperationExample extends GraphQlOperationEntry {
  readonly response: unknown;
}

export interface GraphQlHistoryEntry {
  readonly id: string;
  readonly executedAt: string;
  readonly endpoint: string;
  readonly query: string;
  readonly variables?: Record<string, unknown>;
  readonly result?: GraphQlResponse;
}

export interface GraphQlHistoryStore {
  readonly entries: readonly GraphQlHistoryEntry[];
  add(
    entry: Omit<GraphQlHistoryEntry, "id" | "executedAt">
  ): GraphQlHistoryEntry;
  clear(): void;
}

export interface GraphQlTypeEntry {
  kind: GraphQlTypeKind;
  name: string;
  description?: string;
  sdl: string;
}

export type OperationItem = GraphQlOperationEntry;
export type TypeItem = GraphQlTypeEntry;
export type GraphQLPageItem = OperationItem | TypeItem;
export type OperationOutput = GraphQlOperationEntry;
export type TypeOutput = GraphQlTypeEntry;
export type PageOutput = GraphQLPageItem;
export type OutputEntry = OperationOutput | TypeOutput | OutputGroup;
export interface OutputGroup {
  type: "group";
  path: string;
  entries: OutputEntry[];
}
export interface PagesBuilder {
  operations: readonly GraphQlOperationEntry[];
  types: readonly GraphQlTypeEntry[];
}
export interface SchemaToPagesOptions extends GraphQlSourceOptions {}
export interface GeneratedPageProps {
  items?: readonly GraphQLPageItem[];
}
export interface RenderContext {
  schema: { schema: GraphQLSchema; sdl: string; links?: GraphQLLinks };
}
export interface GraphQLLinks {
  types: Record<string, string>;
  operations: Record<string, string>;
}

export interface PlaygroundRequest {
  url: string;
  query: string;
  variables?: unknown;
  headers: Record<string, string>;
}

export type PlaygroundResult =
  | {
      type: "response";
      status: number;
      time: number;
      body: string;
      contentType: string;
    }
  | { type: "client_error"; message: string };

export interface GraphQlSourceOptions {
  basePath?: string;
  includeTypes?: boolean;
}

export interface GraphQlRequest {
  query: string;
  variables?: Record<string, unknown>;
  operationName?: string;
}

export interface GraphQlResponse<Data = unknown> {
  data?: Data;
  errors?: {
    message: string;
    path?: readonly (string | number)[];
    extensions?: unknown;
  }[];
}

export function loadGraphQlSchema(
  source: string | GraphQLSchema
): GraphQLSchema {
  return typeof source === "string" ? buildSchema(source) : source;
}

export async function loadGraphQlSchemaInput(
  input: GraphQlSchemaInput,
  options: {
    fetch?: typeof fetch;
    cwd?: string;
    introspectUrl?: boolean;
    headers?: Record<string, string>;
  } = {}
): Promise<{ schema: GraphQLSchema; sdl: string }> {
  if (input instanceof GraphQLSchema) {
    return { schema: input, sdl: printSchema(input) };
  }
  if (typeof input === "object" && !Array.isArray(input)) {
    const introspection = "data" in input ? input.data : input;
    const schema = buildClientSchema(introspection as IntrospectionQuery);
    return { schema, sdl: printSchema(schema) };
  }
  const parts = Array.isArray(input) ? input : [input as string];
  const sources = await Promise.all(
    parts.map(async (part) => {
      if (/^https?:\/\//.test(part)) {
        if (options.introspectUrl) {
          const schema = await introspectGraphQlEndpoint(part, options);
          return printSchema(schema);
        }
        const response = await (options.fetch ?? fetch)(part, {
          headers: options.headers,
        });
        if (!response.ok) {
          throw new Error(`Failed to load GraphQL SDL (${response.status})`);
        }
        return response.text();
      }
      if (!part.includes("\n") && /\.(graphqls?|gql)$/i.test(part)) {
        const [{ readFile }, path] = await Promise.all([
          import("node:fs/promises"),
          import("node:path"),
        ]);
        return readFile(
          path.resolve(options.cwd ?? process.cwd(), part),
          "utf8"
        );
      }
      return part;
    })
  );
  const sdl = sources.join("\n\n");
  return { schema: buildSchema(sdl), sdl };
}

export async function introspectGraphQlEndpoint(
  endpoint: string,
  options: {
    fetch?: typeof fetch;
    headers?: Record<string, string>;
    signal?: AbortSignal;
  } = {}
): Promise<GraphQLSchema> {
  const result = await executeGraphQl<IntrospectionQuery>(
    endpoint,
    {
      query: getIntrospectionQuery({
        descriptions: true,
        schemaDescription: true,
      }),
    },
    options
  );
  if (!result.data) {
    throw new Error(
      result.errors?.map((error) => error.message).join("\n") ||
        "GraphQL introspection returned no schema"
    );
  }
  return buildClientSchema(result.data);
}

export function createGraphQlHistoryStore(
  options: {
    storage?: Pick<Storage, "getItem" | "setItem" | "removeItem">;
    key?: string;
    limit?: number;
  } = {}
): GraphQlHistoryStore {
  const storage =
    options.storage ??
    (typeof localStorage === "undefined" ? undefined : localStorage);
  const key = options.key ?? "ngxdocs:graphql:history";
  const limit = options.limit ?? 30;
  let entries = readHistory(storage, key);
  return {
    add(entry) {
      const saved: GraphQlHistoryEntry = {
        ...entry,
        executedAt: new Date().toISOString(),
        id: `${Date.now().toString(36)}-${hashText(`${entry.endpoint}\0${entry.query}\0${JSON.stringify(entry.variables)}`)}`,
      };
      entries = [saved, ...entries].slice(0, limit);
      storage?.setItem(key, JSON.stringify(entries));
      return saved;
    },
    clear() {
      entries = [];
      storage?.removeItem(key);
    },
    get entries() {
      return entries;
    },
  };
}

export function generateGraphQlOperationExample(
  source: string | GraphQLSchema,
  kind: GraphQlOperationKind,
  name: string,
  options: { maxDepth?: number; maxFields?: number } = {}
): GraphQlOperationExample | undefined {
  const schema = loadGraphQlSchema(source);
  const root =
    kind === "query"
      ? schema.getQueryType()
      : (kind === "mutation"
        ? schema.getMutationType()
        : schema.getSubscriptionType());
  const field = root?.getFields()[name];
  if (!field) {
    return undefined;
  }
  const entry = operationEntry(kind, field, options);
  return {
    ...entry,
    response: { data: { [name]: sampleOutput(field.type, options, 0) } },
  };
}

export function getGraphQlOperations(
  source: string | GraphQLSchema
): GraphQlOperationEntry[] {
  const schema = loadGraphQlSchema(source);
  const roots: [
    GraphQlOperationKind,
    ReturnType<GraphQLSchema["getQueryType"]>,
  ][] = [
    ["query", schema.getQueryType()],
    ["mutation", schema.getMutationType()],
    ["subscription", schema.getSubscriptionType()],
  ];
  return roots.flatMap(([kind, root]) =>
    Object.values(root?.getFields() ?? {}).map((field) =>
      operationEntry(kind, field)
    )
  );
}

export function getGraphQlTypes(
  source: string | GraphQLSchema
): GraphQlTypeEntry[] {
  const schema = loadGraphQlSchema(source);
  const rootNames = new Set<string>();
  for (const root of [
    schema.getQueryType(),
    schema.getMutationType(),
    schema.getSubscriptionType(),
  ]) {
    if (root) {
      rootNames.add(root.name);
    }
  }
  return Object.values(schema.getTypeMap())
    .filter((type) => !type.name.startsWith("__") && !rootNames.has(type.name))
    .filter((type) => !(isScalarType(type) && isSpecifiedScalarType(type)))
    .map((type) => ({
      description: type.description ?? undefined,
      kind: getNamedTypeKind(type),
      name: type.name,
      sdl: printType(type),
    }))
    .sort(
      (a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name)
    );
}

export function createGraphQlSource(
  source: string | GraphQLSchema,
  options: GraphQlSourceOptions = {}
): DocsSource {
  const operationFiles: DocsContentFile<DocsFrontmatter>[] =
    getGraphQlOperations(source).map((operation, index) => ({
      attributes: {
        badge: operation.kind,
        description: operation.description,
        order: index,
        section: `${capitalize(operation.kind)} operations`,
        sectionOrder: 70,
        title: operation.name,
      },
      content: operationToMarkdown(operation),
      filename: `operations/${operation.kind}-${slugify(operation.name)}.md`,
      slug: `operations/${operation.kind}-${slugify(operation.name)}`,
    }));
  const typeFiles: DocsContentFile<DocsFrontmatter>[] =
    options.includeTypes === false
      ? []
      : getGraphQlTypes(source).map((type, index) => ({
          attributes: {
            badge: type.kind,
            description: type.description,
            order: index,
            section: "GraphQL types",
            sectionOrder: 71,
            title: type.name,
          },
          content: `# ${type.name}\n\n${type.description ?? ""}\n\n\`\`\`graphql\n${type.sdl}\n\`\`\``,
          filename: `types/${slugify(type.name)}.md`,
          slug: `types/${slugify(type.name)}`,
        }));
  return createSource([...operationFiles, ...typeFiles], {
    basePath: options.basePath ?? "/docs/graphql",
  });
}

export async function executeGraphQl<Data = unknown>(
  endpoint: string,
  request: GraphQlRequest,
  options: {
    headers?: Record<string, string>;
    fetch?: typeof fetch;
    signal?: AbortSignal;
  } = {}
): Promise<GraphQlResponse<Data>> {
  const response = await (options.fetch ?? fetch)(endpoint, {
    body: JSON.stringify(request),
    headers: { "content-type": "application/json", ...options.headers },
    method: "POST",
    signal: options.signal,
  });
  const result = (await response.json()) as GraphQlResponse<Data>;
  if (!response.ok && !result.errors) {
    throw new Error(`GraphQL request failed with ${response.status}`);
  }
  return result;
}

/** Reference-compatible playground fetcher. */
export async function executeGraphQL(
  request: PlaygroundRequest,
  options: { fetch?: typeof fetch; signal?: AbortSignal } = {}
): Promise<PlaygroundResult> {
  const startedAt = performance.now();
  try {
    const response = await (options.fetch ?? fetch)(request.url, {
      body: JSON.stringify({
        query: request.query,
        variables: request.variables,
      }),
      headers: {
        accept: "application/graphql-response+json, application/json",
        "content-type": "application/json",
        ...request.headers,
      },
      method: "POST",
      signal: options.signal,
    });
    return {
      body: await response.text(),
      contentType: response.headers.get("content-type") ?? "",
      status: response.status,
      time: performance.now() - startedAt,
      type: "response",
    };
  } catch (error) {
    return {
      message: error instanceof Error ? error.message : String(error),
      type: "client_error",
    };
  }
}

@Component({
  host: { class: "ngxdocs-graphql" },
  selector: "ngxdocs-graphql-reference",
  styles: `
    :host {
      display: grid;
      grid-template-columns: 16rem minmax(0, 1fr);
      gap: 1.5rem;
    }
    header,
    aside {
      grid-column: 1 / -1;
    }
    header > p:first-child,
    [data-kind] {
      color: var(--brand);
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
    }
    nav {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }
    nav button {
      display: flex;
      gap: 0.5rem;
      padding: 0.65rem;
      border: 1px solid var(--border);
      border-radius: 0.5rem;
      text-align: left;
    }
    nav button[data-active="true"] {
      border-color: var(--brand);
      background: var(--bg-subtle);
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th,
    td {
      border: 1px solid var(--border);
      padding: 0.55rem;
      text-align: left;
    }
    textarea {
      width: 100%;
      min-height: 12rem;
      padding: 0.8rem;
      border: 1px solid var(--border);
      border-radius: 0.6rem;
      font-family: ui-monospace, monospace;
      background: var(--bg-subtle);
      color: inherit;
    }
    .execute {
      margin-top: 0.75rem;
      padding: 0.55rem 0.8rem;
      border-radius: 0.45rem;
      background: var(--brand);
      color: white;
    }
    details {
      border-top: 1px solid var(--border);
      padding-block: 0.75rem;
    }
    pre {
      overflow: auto;
      padding: 0.8rem;
      border-radius: 0.5rem;
      background: var(--bg-subtle);
    }
    @media (max-width: 800px) {
      :host {
        grid-template-columns: 1fr;
      }
      header,
      aside {
        grid-column: auto;
      }
    }
  `,
  template: `
    <header>
      <p>GraphQL</p>
      <h1>{{ title() }}</h1>
      @if (description()) {
        <p>{{ description() }}</p>
      }
    </header>
    <nav aria-label="GraphQL operations">
      @for (
        operation of operations();
        track operation.kind + operation.name;
        let index = $index
      ) {
        <button
          type="button"
          (click)="select(index)"
          [attr.data-active]="selected() === index"
        >
          <span [attr.data-kind]="operation.kind">{{ operation.kind }}</span>
          <code>{{ operation.name }}</code>
        </button>
      }
    </nav>
    @if (activeOperation(); as operation) {
      <article>
        <p>
          <strong>{{ operation.kind }}</strong>
          <code>{{ operation.name }}</code>
        </p>
        <h2>{{ operation.name }}</h2>
        @if (operation.description) {
          <p>{{ operation.description }}</p>
        }
        <p>
          Returns <code>{{ operation.returnType }}</code>
        </p>
        @if (operation.arguments.length) {
          <h3>Arguments</h3>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              @for (argument of operation.arguments; track argument.name) {
                <tr>
                  <td>
                    <code>{{ argument.name }}</code>
                  </td>
                  <td>
                    <code>{{ argument.type }}</code>
                  </td>
                  <td>{{ argument.description }}</td>
                </tr>
              }
            </tbody>
          </table>
        }
        <h3>Operation</h3>
        <textarea
          aria-label="GraphQL operation"
          [value]="query() || operation.document"
          (input)="query.set($any($event.target).value)"
        ></textarea>
        @if (endpoint()) {
          <button
            type="button"
            class="execute"
            (click)="execute()"
            [disabled]="loading()"
          >
            {{ loading() ? "Running…" : "Run operation" }}
          </button>
        }
        @if (result()) {
          <pre><code>{{ result() }}</code></pre>
        }
      </article>
    }
    <aside>
      <h2>Schema types</h2>
      @for (type of types(); track type.name) {
        <details>
          <summary>
            <code>{{ type.name }}</code> · {{ type.kind }}
          </summary>
          <pre><code>{{ type.sdl }}</code></pre>
        </details>
      }
    </aside>
  `,
})
export class GraphQlReference {
  readonly schema = input.required<string | GraphQLSchema>();
  readonly title = input("GraphQL API");
  readonly description = input<string>();
  readonly endpoint = input<string>();
  readonly headers = input<Record<string, string>>({});
  readonly selected = signal(0);
  readonly query = signal("");
  readonly result = signal("");
  readonly loading = signal(false);
  readonly history = signal<readonly GraphQlHistoryEntry[]>([]);
  readonly operations = computed(() => getGraphQlOperations(this.schema()));
  readonly types = computed(() => getGraphQlTypes(this.schema()));
  readonly activeOperation = computed(() => this.operations()[this.selected()]);

  constructor() {
    this.query.set("");
    this.history.set(createGraphQlHistoryStore().entries);
  }

  select(index: number): void {
    this.selected.set(index);
    this.query.set(this.operations()[index]?.document ?? "");
    this.result.set("");
  }

  async execute(): Promise<void> {
    const endpoint = this.endpoint();
    const operation = this.activeOperation();
    if (!endpoint || !operation) {
      return;
    }
    this.loading.set(true);
    try {
      const result = await executeGraphQl(
        endpoint,
        {
          query: this.query() || operation.document,
          variables: operation.variables,
        },
        { headers: this.headers() }
      );
      this.result.set(JSON.stringify(result, null, 2));
      const history = createGraphQlHistoryStore();
      history.add({
        endpoint,
        query: this.query() || operation.document,
        result,
        variables: operation.variables,
      });
      this.history.set(history.entries);
    } catch (error) {
      this.result.set(
        JSON.stringify(
          { error: error instanceof Error ? error.message : String(error) },
          null,
          2
        )
      );
    } finally {
      this.loading.set(false);
    }
  }
}

function operationEntry(
  kind: GraphQlOperationKind,
  field: GraphQLField<unknown, unknown>,
  options: { maxDepth?: number; maxFields?: number } = {}
): GraphQlOperationEntry {
  const operationName = `${capitalize(field.name)}${capitalize(kind)}`;
  const definitions = field.args.map(
    (argument) => `$${argument.name}: ${String(argument.type)}`
  );
  const argumentsList = field.args.map(
    (argument) => `${argument.name}: $${argument.name}`
  );
  const selection = selectionForType(field.type, 0, new Set(), options);
  const document = `${kind} ${operationName}${definitions.length ? `(${definitions.join(", ")})` : ""} {\n  ${field.name}${argumentsList.length ? `(${argumentsList.join(", ")})` : ""}${selection}\n}`;
  return {
    arguments: field.args.map((argument) => ({
      defaultValue: argument.defaultValue,
      description: argument.description ?? undefined,
      name: argument.name,
      required: isNonNullType(argument.type),
      type: String(argument.type),
    })),
    deprecatedReason: field.deprecationReason ?? undefined,
    description: field.description ?? undefined,
    document,
    kind,
    name: field.name,
    returnType: String(field.type),
    variables: Object.fromEntries(
      field.args.map((argument) => [argument.name, sampleInput(argument.type)])
    ),
  };
}

function selectionForType(
  type: GraphQLOutputType,
  depth = 0,
  seen = new Set<string>(),
  options: { maxDepth?: number; maxFields?: number } = {}
): string {
  const named = getNamedType(type);
  const maxDepth = options.maxDepth ?? 3;
  const maxFields = options.maxFields ?? 8;
  if (isUnionType(named)) {
    const member = named.getTypes()[0];
    if (!member || depth >= maxDepth) {
      return " { __typename }";
    }
    const fragment = selectionForType(member, depth + 1, seen, options);
    return ` {\n    __typename\n    ... on ${member.name}${fragment}\n  }`;
  }
  if (
    (!isObjectType(named) && !isInterfaceType(named)) ||
    depth >= maxDepth ||
    seen.has(named.name)
  ) {
    return "";
  }
  const nextSeen = new Set(seen).add(named.name);
  const fields = Object.values(named.getFields())
    .filter(
      (field) => !field.args.some((argument) => isNonNullType(argument.type))
    )
    .slice(0, maxFields)
    .map((field) => {
      const child = selectionForType(field.type, depth + 1, nextSeen, options);
      return `${field.name}${child}`;
    });
  return fields.length
    ? ` {\n    ${fields.join("\n    ")}\n  }`
    : " { __typename }";
}

function sampleOutput(
  type: GraphQLOutputType,
  options: { maxDepth?: number; maxFields?: number },
  depth: number,
  seen = new Set<string>()
): unknown {
  if (isNonNullType(type)) {
    return sampleOutput(type.ofType, options, depth, seen);
  }
  if (isListType(type)) {
    return [sampleOutput(type.ofType, options, depth, seen)];
  }
  const named = getNamedType(type);
  if (isEnumType(named)) {
    return named.getValues()[0]?.name ?? null;
  }
  if (isScalarType(named)) {
    if (named.name === "Int" || named.name === "Float") {
      return 0;
    }
    if (named.name === "Boolean") {
      return false;
    }
    if (named.name === "ID") {
      return "id";
    }
    return "string";
  }
  const object = isUnionType(named) ? named.getTypes()[0] : named;
  if (
    (!isObjectType(object) && !isInterfaceType(object)) ||
    depth >= (options.maxDepth ?? 3) ||
    seen.has(object.name)
  ) {
    return { __typename: object.name };
  }
  const nextSeen = new Set(seen).add(object.name);
  return Object.fromEntries(
    Object.values(object.getFields())
      .filter(
        (field) => !field.args.some((argument) => isNonNullType(argument.type))
      )
      .slice(0, options.maxFields ?? 8)
      .map((field) => [
        field.name,
        sampleOutput(field.type, options, depth + 1, nextSeen),
      ])
  );
}

function sampleInput(type: GraphQLInputType): unknown {
  if (isNonNullType(type)) {
    return sampleInput(type.ofType);
  }
  if (isListType(type)) {
    return [sampleInput(type.ofType)];
  }
  if (isEnumType(type)) {
    return type.getValues()[0]?.name ?? null;
  }
  if (isInputObjectType(type)) {
    return Object.fromEntries(
      Object.values(type.getFields())
        .filter(
          (field) =>
            isNonNullType(field.type) || field.defaultValue !== undefined
        )
        .map((field) => [
          field.name,
          field.defaultValue ?? sampleInput(field.type),
        ])
    );
  }
  if (isScalarType(type)) {
    if (type.name === "Int" || type.name === "Float") {
      return 0;
    }
    if (type.name === "Boolean") {
      return false;
    }
    if (type.name === "ID") {
      return "id";
    }
  }
  return "string";
}

export function getNamedTypeKind(type: GraphQLNamedType): GraphQlTypeKind {
  if (isObjectType(type)) {
    return "object";
  }
  if (isInputObjectType(type)) {
    return "input";
  }
  if (isEnumType(type)) {
    return "enum";
  }
  if (isInterfaceType(type)) {
    return "interface";
  }
  if (isUnionType(type)) {
    return "union";
  }
  return "scalar";
}

function operationToMarkdown(operation: GraphQlOperationEntry): string {
  return `# ${operation.name}\n\n${operation.description ?? ""}\n\nReturns \`${operation.returnType}\`.\n\n\`\`\`graphql\n${operation.document}\n\`\`\``;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function slugify(value: string): string {
  return value
    .replaceAll(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-");
}

function readHistory(
  storage: Pick<Storage, "getItem"> | undefined,
  key: string
): GraphQlHistoryEntry[] {
  try {
    const value = storage?.getItem(key);
    return value ? (JSON.parse(value) as GraphQlHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

function hashText(value: string): string {
  let hash = 2_166_136_261;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.codePointAt(index) ?? 0;
    hash = Math.imul(hash, 16_777_619);
  }
  return (hash >>> 0).toString(36);
}
