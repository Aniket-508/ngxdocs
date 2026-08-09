import { Component, computed, input, signal } from "@angular/core";
import { JsonSchemaView, resolveJsonPointer } from "@ngxdocs/api-docs";
import type { JsonSchema } from "@ngxdocs/api-docs";
import { createSource } from "ngxdocs-core";
import type {
  DocsContentFile,
  DocsFrontmatter,
  DocsSource,
} from "ngxdocs-core";
import { parse as parseYaml } from "yaml";

export interface AsyncApiReferenceObject {
  $ref: string;
}

export interface AsyncApiMessage {
  name?: string;
  title?: string;
  summary?: string;
  description?: string;
  contentType?: string;
  headers?: JsonSchema;
  payload?: JsonSchema;
  examples?: {
    name?: string;
    summary?: string;
    payload?: unknown;
    headers?: unknown;
  }[];
  traits?: (AsyncApiMessage | AsyncApiReferenceObject)[];
  correlationId?:
    | { description?: string; location: string }
    | AsyncApiReferenceObject;
}

export interface AsyncApiChannel {
  address?: string;
  description?: string;
  messages?: Record<string, AsyncApiMessage | AsyncApiReferenceObject>;
  parameters?: Record<string, { description?: string; location?: string }>;
  bindings?: Record<string, unknown>;
  publish?: AsyncApiV2Operation;
  subscribe?: AsyncApiV2Operation;
}

export interface AsyncApiV2Operation {
  operationId?: string;
  summary?: string;
  description?: string;
  tags?: { name: string }[];
  message?:
    | AsyncApiMessage
    | AsyncApiReferenceObject
    | { oneOf: (AsyncApiMessage | AsyncApiReferenceObject)[] };
  bindings?: Record<string, unknown>;
}

export interface AsyncApiOperation {
  action: "send" | "receive";
  channel: AsyncApiChannel | AsyncApiReferenceObject;
  title?: string;
  summary?: string;
  description?: string;
  tags?: { name: string }[];
  messages?: (AsyncApiMessage | AsyncApiReferenceObject)[];
  bindings?: Record<string, unknown>;
  traits?: (Partial<AsyncApiOperation> | AsyncApiReferenceObject)[];
}

export interface AsyncApiServer {
  host?: string;
  url?: string;
  protocol: string;
  protocolVersion?: string;
  pathname?: string;
  description?: string;
  variables?: Record<
    string,
    { default?: string; enum?: string[]; description?: string }
  >;
  bindings?: Record<string, unknown>;
}

export interface AsyncApiDocument {
  asyncapi: string;
  info: { title: string; version: string; description?: string };
  defaultContentType?: string;
  servers?: Record<string, AsyncApiServer>;
  channels?: Record<string, AsyncApiChannel>;
  operations?: Record<string, AsyncApiOperation>;
  components?: {
    messages?: Record<string, AsyncApiMessage>;
    schemas?: Record<string, JsonSchema>;
    messageTraits?: Record<string, AsyncApiMessage>;
    operationTraits?: Record<string, Partial<AsyncApiOperation>>;
    correlationIds?: Record<string, { description?: string; location: string }>;
  };
}

export interface AsyncApiOperationEntry {
  id: string;
  action: "send" | "receive";
  channelId: string;
  address: string;
  summary: string;
  description?: string;
  tags: string[];
  messages: AsyncApiMessage[];
  bindings?: Record<string, unknown>;
}

export interface AsyncApiBindingEntry {
  readonly protocol: string;
  readonly version?: string;
  readonly values: readonly { name: string; value: unknown }[];
}

export interface GeneratedAsyncApiFile {
  readonly path: string;
  readonly content: string;
}

export interface GenerateAsyncApiFilesOptions extends AsyncApiSourceOptions {
  includeIndex?: boolean;
  includeMeta?: boolean;
}

export interface OutputFile {
  path: string;
  content: string;
}

export interface AsyncApiGeneratorInput {
  getSchemas(): Promise<Record<string, { bundled: AsyncApiDocument }>>;
  _getWatchPaths(): string[];
}

export interface GenerateFilesIndexItem {
  path: string;
  title?: string;
  description?: string;
  only?: string[];
}

export interface Config extends AsyncApiSourceOptions {
  input: AsyncApiGeneratorInput;
  output: string;
  watch?: boolean;
  index?: {
    items:
      | GenerateFilesIndexItem[]
      | ((context: BeforeWriteContext) => GenerateFilesIndexItem[]);
    url:
      | ((filePath: string) => string)
      | { baseUrl: string; contentDir: string };
  };
  meta?: boolean | { folderStyle?: "folder" | "separator" };
  beforeWrite?: (
    this: BeforeWriteContext,
    files: OutputFile[]
  ) => void | Promise<void>;
}

export interface BeforeWriteContext {
  readonly generated: Record<string, OutputFile[]>;
  readonly generatedEntries: Record<string, AsyncApiOperationEntry[]>;
}

export interface RenderContext {
  schema: AsyncApiDocument;
  storageKeyPrefix: string;
}

export type OperationOutput = AsyncApiOperationEntry;
export type PageOutput = GeneratedAsyncApiFile;
export type OutputEntry = OperationOutput | PageOutput;
export interface OutputGroup {
  type: "group";
  path: string;
  entries: OutputEntry[];
}
export interface PagesBuilderConfig extends AsyncApiSourceOptions {}
export interface PagesBuilder extends PagesBuilderConfig {}
export type OperationItem = AsyncApiOperationEntry;
export interface GeneratedPageProps {
  document: string;
  operation?: AsyncApiOperationEntry;
}

export async function loadAsyncApiDocument(
  input: string | AsyncApiDocument,
  options: { fetch?: typeof fetch; cwd?: string } = {}
): Promise<AsyncApiDocument> {
  if (typeof input !== "string") {
    return input;
  }
  let source = input;
  if (/^https?:\/\//.test(input)) {
    const response = await (options.fetch ?? fetch)(input);
    if (!response.ok) {
      throw new Error(`Failed to load AsyncAPI document (${response.status})`);
    }
    source = await response.text();
  } else if (
    !input.includes("\n") &&
    !input.trimStart().startsWith("[") &&
    !input.trimStart().startsWith("{")
  ) {
    const [{ readFile }, path] = await Promise.all([
      import("node:fs/promises"),
      import("node:path"),
    ]);
    source = await readFile(
      path.resolve(options.cwd ?? process.cwd(), input),
      "utf8"
    );
  }
  const document = parseYaml(source) as AsyncApiDocument;
  if (!document?.asyncapi) {
    throw new Error("Invalid AsyncAPI document: missing asyncapi version");
  }
  return document;
}

export function mergeAsyncApiTraits<T extends object>(
  target: T,
  traits: readonly object[]
): T {
  return traits.reduce<T>(
    (value, trait) => mergeTraitLayer(value, trait) as T,
    target
  );
}

export function getAsyncApiBindings(
  bindings: Record<string, unknown> = {}
): AsyncApiBindingEntry[] {
  return Object.entries(bindings).map(([protocol, raw]) => {
    const record = isRecord(raw) ? raw : { value: raw };
    const version =
      typeof record["bindingVersion"] === "string"
        ? record["bindingVersion"]
        : undefined;
    return {
      protocol,
      values: Object.entries(record)
        .filter(([name]) => name !== "bindingVersion")
        .map(([name, value]) => ({ name, value })),
      version,
    };
  });
}

export function generateAsyncApiFiles(
  document: AsyncApiDocument,
  options: GenerateAsyncApiFilesOptions = {}
): GeneratedAsyncApiFile[] {
  const operations = getAsyncApiOperations(document);
  const files = operations.map((operation) => ({
    content: operationToMarkdown(operation),
    path: `${slugify(operation.id)}.md`,
  }));
  if (options.includeIndex !== false) {
    files.unshift({
      content: `# ${document.info.title}\n\n${document.info.description ?? ""}\n\n${operations
        .map(
          (operation) => `- [${operation.summary}](./${slugify(operation.id)})`
        )
        .join("\n")}`,
      path: "index.md",
    });
  }
  if (options.includeMeta) {
    files.push({
      content: JSON.stringify(
        {
          pages: files
            .filter((file) => file.path.endsWith(".md"))
            .map((file) => file.path.replace(/\.md$/, "")),
          title: document.info.title,
        },
        null,
        2
      ),
      path: "meta.json",
    });
  }
  return files;
}

export async function writeAsyncApiFiles(
  document: AsyncApiDocument,
  output: string,
  options: GenerateAsyncApiFilesOptions = {}
): Promise<GeneratedAsyncApiFile[]> {
  const [{ mkdir, writeFile }, path] = await Promise.all([
    import("node:fs/promises"),
    import("node:path"),
  ]);
  const files = generateAsyncApiFiles(document, options);
  await Promise.all(
    files.map(async (file) => {
      const destination = path.join(output, file.path);
      await mkdir(path.dirname(destination), { recursive: true });
      await writeFile(destination, file.content, "utf8");
    })
  );
  return files;
}

/** Reference-compatible file generator used by build scripts. */
export async function generateFiles(options: Config): Promise<void> {
  const write = async () => {
    const files = await generateFilesOnly(options);
    const [{ mkdir, writeFile }, path] = await Promise.all([
      import("node:fs/promises"),
      import("node:path"),
    ]);
    await Promise.all(
      files.map(async (file) => {
        const destination = path.join(options.output, file.path);
        await mkdir(path.dirname(destination), { recursive: true });
        await writeFile(destination, file.content, "utf8");
      })
    );
  };

  await write();
  if (options.watch) {
    const { watch } = await import("node:fs");
    for (const target of options.input._getWatchPaths()) {
      watch(target, () => void write());
    }
  }
}

export async function generateFilesOnly(
  options: Omit<Config, "output"> & { output?: string }
): Promise<OutputFile[]> {
  const schemas = await options.input.getSchemas();
  const schemaEntries = Object.entries(schemas);
  if (schemaEntries.length === 0) {
    throw new Error("No input files found.");
  }

  const files: OutputFile[] = [];
  const generated: Record<string, OutputFile[]> = {};
  const generatedEntries: Record<string, AsyncApiOperationEntry[]> = {};
  const many = schemaEntries.length > 1;
  for (const [id, schema] of schemaEntries) {
    const operations = getAsyncApiOperations(schema.bundled);
    const prefix = many
      ? `${slugify(id.replace(/\.(?:ya?ml|json)$/i, ""))}/`
      : "";
    const output = generateAsyncApiFiles(schema.bundled, {
      ...options,
      includeIndex: false,
      includeMeta: false,
    }).map((file) => ({ ...file, path: `${prefix}${file.path}` }));
    generated[id] = output;
    generatedEntries[id] = operations;
    files.push(...output);
  }

  const context: BeforeWriteContext = { generated, generatedEntries };
  if (options.meta) {
    files.push({
      content: JSON.stringify(
        {
          pages: files
            .filter((file) => file.path.endsWith(".md"))
            .map((file) => file.path.replace(/\.md$/, "")),
        },
        null,
        2
      ),
      path: "meta.json",
    });
  }
  if (options.index) {
    const items =
      typeof options.index.items === "function"
        ? options.index.items(context)
        : options.index.items;
    for (const item of items) {
      const candidates =
        item.only?.flatMap((id) => generated[id] ?? []) ?? files;
      const links = candidates
        .filter((file) => file.path.endsWith(".md"))
        .map((file) => {
          const href =
            typeof options.index!.url === "function"
              ? options.index!.url(file.path)
              : `${options.index!.url.baseUrl.replace(/\/$/, "")}/${file.path.replace(/\.md$/, "")}`;
          return `- [${file.path.replace(/\.md$/, "")} ](${href})`;
        });
      files.push({
        content: `# ${item.title ?? "Overview"}\n\n${item.description ?? ""}\n\n${links.join("\n")}`,
        path: /\.[a-z]+$/i.test(item.path) ? item.path : `${item.path}.md`,
      });
    }
  }

  await options.beforeWrite?.call(context, files);
  return files;
}

export interface AsyncApiSourceOptions {
  basePath?: string;
  groupBy?: "channel" | "tag";
}

export function getAsyncApiOperations(
  document: AsyncApiDocument
): AsyncApiOperationEntry[] {
  const output: AsyncApiOperationEntry[] = [];
  for (const [id, operation] of Object.entries(document.operations ?? {})) {
    const resolvedOperation = applyOperationTraits(document, operation);
    const channel = resolveObject<AsyncApiChannel>(
      document,
      resolvedOperation.channel
    );
    const channelId =
      referenceName(resolvedOperation.channel) ??
      findChannelId(document, channel) ??
      id;
    output.push({
      action: resolvedOperation.action,
      address: channel.address ?? channelId,
      bindings: resolvedOperation.bindings ?? channel.bindings,
      channelId,
      description: resolvedOperation.description ?? channel.description,
      id,
      messages: resolveMessages(
        document,
        resolvedOperation.messages ?? Object.values(channel.messages ?? {})
      ),
      summary:
        resolvedOperation.summary ?? resolvedOperation.title ?? idToLabel(id),
      tags: resolvedOperation.tags?.map((tag) => tag.name) ?? [],
    });
  }

  for (const [channelId, channel] of Object.entries(document.channels ?? {})) {
    for (const [key, action] of [
      ["publish", "send"],
      ["subscribe", "receive"],
    ] as const) {
      const operation = channel[key];
      if (!operation) {
        continue;
      }
      const id = operation.operationId ?? `${action}-${channelId}`;
      output.push({
        action,
        address: channel.address ?? channelId,
        bindings: operation.bindings ?? channel.bindings,
        channelId,
        description: operation.description ?? channel.description,
        id,
        messages: resolveV2Messages(document, operation.message),
        summary: operation.summary ?? idToLabel(id),
        tags: operation.tags?.map((tag) => tag.name) ?? [],
      });
    }
  }
  return output;
}

export function resolveAsyncApiServerUrl(server: AsyncApiServer): string {
  const template =
    server.url ?? [server.host, server.pathname].filter(Boolean).join("");
  const resolved = Object.entries(server.variables ?? {}).reduce(
    (value, [name, variable]) =>
      value.replaceAll(
        `{${name}}`,
        variable.default ?? variable.enum?.[0] ?? `{${name}}`
      ),
    template
  );
  return resolved.includes("://")
    ? resolved
    : `${server.protocol}://${resolved}`;
}

export function createAsyncApiSource(
  document: AsyncApiDocument,
  options: AsyncApiSourceOptions = {}
): DocsSource {
  const operations = getAsyncApiOperations(document);
  const files: DocsContentFile<DocsFrontmatter>[] = operations.map(
    (operation, index) => ({
      attributes: {
        badge: operation.action,
        description: operation.description,
        order: index,
        section:
          options.groupBy === "tag"
            ? (operation.tags[0] ?? "AsyncAPI")
            : operation.channelId,
        sectionOrder: 60,
        title: operation.summary,
      },
      content: operationToMarkdown(operation),
      filename: `${slugify(operation.id)}.md`,
      slug: slugify(operation.id),
    })
  );
  return createSource(files, {
    basePath: options.basePath ?? "/docs/asyncapi",
  });
}

@Component({
  host: { class: "ngxdocs-asyncapi" },
  imports: [JsonSchemaView],
  selector: "ngxdocs-asyncapi-reference",
  styles: `
    :host {
      display: grid;
      grid-template-columns: 18rem minmax(0, 1fr);
      gap: 1.5rem;
    }
    header,
    :host > label {
      grid-column: 1 / -1;
    }
    header > p:first-child {
      color: var(--brand);
      font-weight: 700;
      font-size: 0.75rem;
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
    [data-action] {
      color: var(--brand);
      font-size: 0.7rem;
      font-weight: 700;
      text-transform: uppercase;
    }
    select {
      margin-inline-start: 0.5rem;
      padding: 0.4rem;
      border: 1px solid var(--border);
      border-radius: 0.4rem;
    }
    .message {
      margin-top: 1.5rem;
      border-top: 1px solid var(--border);
      padding-top: 1rem;
    }
    @media (max-width: 800px) {
      :host {
        grid-template-columns: 1fr;
      }
      header,
      :host > label {
        grid-column: auto;
      }
    }
  `,
  template: `
    <header>
      <p>AsyncAPI {{ document().asyncapi }}</p>
      <h1>{{ document().info.title }}</h1>
      <span>v{{ document().info.version }}</span>
      @if (document().info.description) {
        <p>{{ document().info.description }}</p>
      }
    </header>
    @if (servers().length) {
      <label>
        Server
        <select (change)="selectedServer.set(+$any($event.target).value)">
          @for (server of servers(); track server[0]; let index = $index) {
            <option [value]="index">
              {{ server[0] }} · {{ serverUrl(server[1]) }}
            </option>
          }
        </select>
      </label>
    }
    <nav aria-label="AsyncAPI operations">
      @for (operation of operations(); track operation.id; let index = $index) {
        <button
          type="button"
          (click)="selected.set(index)"
          [attr.data-active]="selected() === index"
        >
          <span [attr.data-action]="operation.action">{{
            operation.action
          }}</span>
          <code>{{ operation.address }}</code>
        </button>
      }
    </nav>
    @if (activeOperation(); as operation) {
      <article>
        <p>
          <strong>{{ operation.action }}</strong>
          <code>{{ operation.address }}</code>
        </p>
        <h2>{{ operation.summary }}</h2>
        @if (operation.description) {
          <p>{{ operation.description }}</p>
        }
        @for (
          binding of bindingEntries(operation.bindings);
          track binding.protocol
        ) {
          <details class="binding">
            <summary>
              {{ binding.protocol }} binding {{ binding.version || "" }}
            </summary>
            @for (entry of binding.values; track entry.name) {
              <p>
                <code>{{ entry.name }}</code
                >: {{ displayValue(entry.value) }}
              </p>
            } @empty {
              <p>No additional configuration for this binding.</p>
            }
          </details>
        }
        @for (
          message of operation.messages;
          track message.name ?? message.title ?? $index
        ) {
          <section class="message">
            <p>Message</p>
            <h3>{{ message.title || message.name || "Message" }}</h3>
            @if (message.description) {
              <p>{{ message.description }}</p>
            }
            @if (correlation(message); as value) {
              <p>
                <strong>Correlation ID</strong>
                <code>{{ value.location }}</code>
              </p>
            }
            @if (message.payload; as payload) {
              <ngxdocs-json-schema
                [schema]="payload"
                [document]="schemaDocument()"
                title="Payload"
              />
            }
          </section>
        }
      </article>
    }
  `,
})
export class AsyncApiReference {
  readonly document = input.required<AsyncApiDocument>();
  readonly selected = signal(0);
  readonly selectedServer = signal(0);
  readonly operations = computed(() => getAsyncApiOperations(this.document()));
  readonly activeOperation = computed(() => this.operations()[this.selected()]);
  readonly servers = computed(() =>
    Object.entries(this.document().servers ?? {})
  );

  serverUrl(server: AsyncApiServer): string {
    return resolveAsyncApiServerUrl(server);
  }

  bindingEntries(bindings?: Record<string, unknown>): AsyncApiBindingEntry[] {
    return getAsyncApiBindings(bindings);
  }

  correlation(
    message: AsyncApiMessage
  ): { description?: string; location: string } | undefined {
    if (!message.correlationId) {
      return undefined;
    }
    return resolveObject(this.document(), message.correlationId);
  }

  displayValue(value: unknown): string {
    return typeof value === "string" ? value : JSON.stringify(value);
  }

  schemaDocument(): JsonSchema {
    return this.document() as unknown as JsonSchema;
  }
}

function resolveMessages(
  document: AsyncApiDocument,
  messages: (AsyncApiMessage | AsyncApiReferenceObject)[]
): AsyncApiMessage[] {
  return messages.map((message) =>
    applyMessageTraits(document, resolveObject(document, message))
  );
}

function resolveV2Messages(
  document: AsyncApiDocument,
  message: AsyncApiV2Operation["message"]
): AsyncApiMessage[] {
  if (!message) {
    return [];
  }
  if ("oneOf" in message) {
    return resolveMessages(document, message.oneOf);
  }
  return resolveMessages(document, [message]);
}

function resolveObject<T>(
  document: AsyncApiDocument,
  value: T | AsyncApiReferenceObject
): T {
  if (value && typeof value === "object" && "$ref" in value) {
    return resolveJsonPointer(document, value.$ref) as T;
  }
  return value as T;
}

function applyOperationTraits(
  document: AsyncApiDocument,
  operation: AsyncApiOperation
): AsyncApiOperation {
  if (!operation.traits?.length) {
    return operation;
  }
  const { traits, ...target } = operation;
  return mergeAsyncApiTraits(
    target,
    traits.map((trait) => resolveObject(document, trait))
  );
}

function applyMessageTraits(
  document: AsyncApiDocument,
  message: AsyncApiMessage
): AsyncApiMessage {
  if (!message.traits?.length) {
    return message;
  }
  const { traits, ...target } = message;
  return mergeAsyncApiTraits(
    target,
    traits.map((trait) => resolveObject(document, trait))
  );
}

function mergeTraitLayer(
  target: object,
  trait: object
): Record<string, unknown> {
  const result: Record<string, unknown> = { ...trait, ...target };
  for (const [key, traitValue] of Object.entries(trait)) {
    const targetValue = (target as Record<string, unknown>)[key];
    if (isRecord(targetValue) && isRecord(traitValue)) {
      result[key] = mergeTraitLayer(targetValue, traitValue);
    }
  }
  delete result["traits"];
  return result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function referenceName(
  value: AsyncApiChannel | AsyncApiReferenceObject
): string | undefined {
  if (!("$ref" in value)) {
    return undefined;
  }
  const parts = value.$ref.split("/");
  return parts.at(-1);
}

function findChannelId(
  document: AsyncApiDocument,
  target: AsyncApiChannel
): string | undefined {
  return Object.entries(document.channels ?? {}).find(
    ([, channel]) => channel === target
  )?.[0];
}

function operationToMarkdown(operation: AsyncApiOperationEntry): string {
  const messages = operation.messages
    .map((message) => `- ${message.title ?? message.name ?? "Message"}`)
    .join("\n");
  return `# ${operation.summary}\n\n${operation.description ?? ""}\n\n\`${operation.action.toUpperCase()} ${operation.address}\`\n\n## Messages\n\n${messages || "No messages."}`;
}

function idToLabel(value: string): string {
  return value.replaceAll(/([a-z])([A-Z])/g, "$1 $2").replaceAll(/[-_]+/g, " ");
}

function slugify(value: string): string {
  return value
    .replaceAll(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-|-$/g, "");
}
