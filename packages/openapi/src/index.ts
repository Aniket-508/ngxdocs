import { Component, computed, input, signal } from "@angular/core";
import { JsonSchemaView, sampleFromSchema } from "@ngxdocs/api-docs";
import type { JsonSchema } from "@ngxdocs/api-docs";
import { createSource } from "ngxdocs-core";
import type {
  DocsContentFile,
  DocsFrontmatter,
  DocsSource,
} from "ngxdocs-core";
import { parse as parseYaml } from "yaml";

export type HttpMethod =
  | "get"
  | "post"
  | "put"
  | "patch"
  | "delete"
  | "head"
  | "options";

export type OpenApiSchema = JsonSchema;

export interface OpenApiParameter {
  name: string;
  in: "path" | "query" | "header" | "cookie";
  description?: string;
  required?: boolean;
  schema?: OpenApiSchema;
  example?: unknown;
}

export interface OpenApiOperation {
  operationId?: string;
  summary?: string;
  description?: string;
  tags?: string[];
  deprecated?: boolean;
  parameters?: OpenApiParameter[];
  security?: Record<string, string[]>[];
  requestBody?: {
    required?: boolean;
    content?: Record<string, { schema?: OpenApiSchema; example?: unknown }>;
  };
  responses?: Record<
    string,
    {
      description: string;
      content?: Record<string, { schema?: OpenApiSchema; example?: unknown }>;
    }
  >;
}

export type OpenApiPathItem = Partial<Record<HttpMethod, OpenApiOperation>> & {
  parameters?: OpenApiParameter[];
};

export interface OpenApiDocument {
  openapi: string;
  info: { title: string; version: string; description?: string };
  servers?: { url: string; description?: string }[];
  paths: Record<string, OpenApiPathItem>;
  webhooks?: Record<string, OpenApiPathItem>;
  security?: Record<string, string[]>[];
  components?: {
    schemas?: Record<string, OpenApiSchema>;
    securitySchemes?: Record<string, OpenApiSecurityScheme>;
  };
}

export type OpenApiSecurityScheme =
  | {
      type: "apiKey";
      in: "query" | "header" | "cookie";
      name: string;
      description?: string;
    }
  | {
      type: "http";
      scheme: string;
      bearerFormat?: string;
      description?: string;
    }
  | {
      type: "oauth2";
      flows: Record<
        string,
        {
          authorizationUrl?: string;
          tokenUrl?: string;
          refreshUrl?: string;
          scopes: Record<string, string>;
        }
      >;
      description?: string;
    }
  | { type: "openIdConnect"; openIdConnectUrl: string; description?: string };

export interface OpenApiAuthValue {
  readonly token?: string;
  readonly username?: string;
  readonly password?: string;
  readonly value?: string;
}

export interface OpenApiRequestValues {
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
  headers?: Record<string, string>;
  cookies?: Record<string, string>;
  body?: unknown;
  auth?: Record<string, OpenApiAuthValue>;
}

export interface OpenApiEndpoint {
  method: HttpMethod;
  path: string;
  operation: OpenApiOperation;
  parameters: readonly OpenApiParameter[];
  slug: string;
  kind: "operation" | "webhook";
}

export interface OpenApiSourceOptions {
  basePath?: string;
  groupBy?: "tag" | "path";
  includeIndex?: boolean;
  title?: string;
  description?: string;
}

const METHODS: readonly HttpMethod[] = [
  "get",
  "post",
  "put",
  "patch",
  "delete",
  "head",
  "options",
];

export function getOpenApiEndpoints(
  document: OpenApiDocument
): OpenApiEndpoint[] {
  const endpoints: OpenApiEndpoint[] = [];
  const groups = [
    ["operation", document.paths],
    ["webhook", document.webhooks ?? {}],
  ] as const;
  for (const [kind, paths] of groups) {
    for (const [path, item] of Object.entries(paths)) {
      for (const method of METHODS) {
        const operation = item[method];
        if (!operation) {
          continue;
        }
        const id = operation.operationId || `${method}-${path}`;
        endpoints.push({
          kind,
          method,
          operation,
          parameters: [
            ...(item.parameters ?? []),
            ...(operation.parameters ?? []),
          ],
          path,
          slug: slugify(id),
        });
      }
    }
  }
  return endpoints;
}

export function groupOpenApiEndpoints(
  endpoints: readonly OpenApiEndpoint[],
  groupBy: "tag" | "path" = "tag"
): readonly { label: string; endpoints: readonly OpenApiEndpoint[] }[] {
  const groups = new Map<string, OpenApiEndpoint[]>();
  for (const endpoint of endpoints) {
    const labels =
      groupBy === "path"
        ? [endpoint.path.split("/").filter(Boolean)[0] || "API"]
        : (endpoint.operation.tags?.length
          ? endpoint.operation.tags
          : [endpoint.kind === "webhook" ? "Webhooks" : "Other"]);
    for (const label of labels) {
      const current = groups.get(label) ?? [];
      current.push(endpoint);
      groups.set(label, current);
    }
  }
  return [...groups].map(([label, groupedEndpoints]) => ({
    endpoints: groupedEndpoints,
    label,
  }));
}

export async function loadOpenApiDocument(
  input: string | OpenApiDocument,
  options: { fetch?: typeof fetch; cwd?: string } = {}
): Promise<OpenApiDocument> {
  if (typeof input !== "string") {
    return input;
  }
  const source = await loadOpenApiText(input, options);
  const document = parseYaml(source) as OpenApiDocument;
  if (!document?.openapi) {
    throw new Error("Invalid OpenAPI document: missing openapi version");
  }
  return document;
}

export async function bundleOpenApiDocument(
  input: string | OpenApiDocument,
  options: { fetch?: typeof fetch; cwd?: string; baseUrl?: string } = {}
): Promise<OpenApiDocument> {
  const document = await loadOpenApiDocument(input, options);
  const base =
    typeof input === "string" && !input.includes("\n")
      ? input
      : options.baseUrl;
  const cache = new Map<string, unknown>();
  return (await bundleReferences(
    document,
    document,
    base,
    options,
    cache,
    new Set()
  )) as OpenApiDocument;
}

export function createOpenApiRequest(
  document: OpenApiDocument,
  endpoint: OpenApiEndpoint,
  server: string,
  values: OpenApiRequestValues = {}
): Request {
  let { path } = endpoint;
  for (const parameter of endpoint.parameters.filter(
    (item) => item.in === "path"
  )) {
    const value =
      values.path?.[parameter.name] ??
      parameter.example ??
      sampleFromSchema(parameter.schema ?? {});
    path = path.replaceAll(
      `{${parameter.name}}`,
      encodeURIComponent(String(value))
    );
  }
  const url = new URL(`${server.replace(/\/$/, "")}${path}`);
  for (const parameter of endpoint.parameters.filter(
    (item) => item.in === "query"
  )) {
    const value = values.query?.[parameter.name] ?? parameter.example;
    if (value !== undefined) {
      url.searchParams.set(parameter.name, String(value));
    }
  }
  const headers = new Headers(values.headers);
  const cookies = { ...values.cookies };
  applyOpenApiSecurity(
    document,
    endpoint,
    url,
    headers,
    cookies,
    values.auth ?? {}
  );
  if (Object.keys(cookies).length) {
    headers.set(
      "cookie",
      Object.entries(cookies)
        .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
        .join("; ")
    );
  }
  const media = endpoint.operation.requestBody?.content?.["application/json"];
  const body =
    values.body ??
    media?.example ??
    (media?.schema
      ? sampleFromSchema(media.schema, document as unknown as JsonSchema)
      : undefined);
  if (body !== undefined) {
    headers.set("content-type", "application/json");
  }
  return new Request(url, {
    body:
      body === undefined ||
      endpoint.method === "get" ||
      endpoint.method === "head"
        ? undefined
        : JSON.stringify(body),
    headers,
    method: endpoint.method.toUpperCase(),
  });
}

export function applyOpenApiSecurity(
  document: OpenApiDocument,
  endpoint: OpenApiEndpoint,
  url: URL,
  headers: Headers,
  cookies: Record<string, string>,
  auth: Record<string, OpenApiAuthValue>
): void {
  const requirements = endpoint.operation.security ?? document.security ?? [];
  const selected = requirements.find((requirement) =>
    Object.keys(requirement).every((name) => auth[name])
  );
  if (!selected) {
    return;
  }
  for (const name of Object.keys(selected)) {
    const scheme = document.components?.securitySchemes?.[name];
    const value = auth[name];
    if (!scheme || !value) {
      continue;
    }
    if (scheme.type === "apiKey") {
      const token = value.value ?? value.token ?? "";
      if (scheme.in === "header") {
        headers.set(scheme.name, token);
      } else if (scheme.in === "query") {
        url.searchParams.set(scheme.name, token);
      } else {
        cookies[scheme.name] = token;
      }
    } else if (
      scheme.type === "http" &&
      scheme.scheme.toLowerCase() === "basic"
    ) {
      headers.set(
        "authorization",
        `Basic ${encodeBase64(`${value.username ?? ""}:${value.password ?? ""}`)}`
      );
    } else {
      headers.set(
        "authorization",
        `Bearer ${value.token ?? value.value ?? ""}`
      );
    }
  }
}

export async function executeOpenApiRequest(
  request: Request,
  fetcher: typeof fetch = fetch
): Promise<{ status: number; headers: Record<string, string>; body: unknown }> {
  const response = await fetcher(request);
  const text = await response.text();
  let body: unknown = text;
  try {
    body = text ? JSON.parse(text) : undefined;
  } catch {
    // Preserve non-JSON response bodies.
  }
  return {
    body,
    headers: Object.fromEntries(response.headers),
    status: response.status,
  };
}

export function createOpenApiSource(
  document: OpenApiDocument,
  options: OpenApiSourceOptions = {}
): DocsSource {
  const basePath = options.basePath ?? "/docs/api";
  const endpoints = getOpenApiEndpoints(document);
  const files: DocsContentFile<DocsFrontmatter>[] = endpoints.map(
    (endpoint, index) => ({
      attributes: {
        badge: endpoint.method.toUpperCase(),
        description: endpoint.operation.description,
        order: index,
        section:
          options.groupBy === "path"
            ? endpoint.path.split("/").filter(Boolean)[0] || "API"
            : endpoint.operation.tags?.[0] || "API Reference",
        sectionOrder: 50,
        title:
          endpoint.operation.summary ||
          endpoint.operation.operationId ||
          endpoint.path,
      },
      content: endpointToMarkdown(endpoint, document),
      filename: `${endpoint.slug}.md`,
      slug: endpoint.slug,
    })
  );
  if (options.includeIndex !== false) {
    const title = options.title ?? document.info.title;
    const description =
      options.description ?? document.info.description ?? "API reference";
    const groups = groupOpenApiEndpoints(endpoints, options.groupBy);
    files.unshift({
      attributes: {
        description,
        order: -1,
        section: "API Reference",
        sectionOrder: 50,
        title,
      },
      content: [
        `# ${title}`,
        "",
        description,
        "",
        ...groups.flatMap((group) => [
          `## ${group.label}`,
          "",
          ...group.endpoints.map(
            (endpoint) =>
              `- [\`${endpoint.method.toUpperCase()}\` ${endpoint.operation.summary || endpoint.operation.operationId || endpoint.path}](./${endpoint.slug})`
          ),
          "",
        ]),
      ].join("\n"),
      filename: "index.md",
      slug: "",
    });
  }
  return createSource(files, { basePath });
}

export function generateRequestSample(
  endpoint: OpenApiEndpoint,
  server: string,
  language: "curl" | "javascript" | "python" | "go" = "curl"
): string {
  const url = `${server.replace(/\/$/, "")}${endpoint.path}`;
  const requiredHeaders = endpoint.parameters
    .filter((parameter) => parameter.in === "header" && parameter.required)
    .map(
      (parameter) =>
        [
          parameter.name,
          String(parameter.example ?? `<${parameter.name}>`),
        ] as const
    );
  const requestMedia =
    endpoint.operation.requestBody?.content?.["application/json"];
  const body =
    requestMedia?.example ??
    (requestMedia?.schema ? sampleFromSchema(requestMedia.schema) : undefined);

  if (language === "javascript") {
    return `const response = await fetch(${JSON.stringify(url)}, {\n  method: ${JSON.stringify(endpoint.method.toUpperCase())},\n  headers: ${JSON.stringify(Object.fromEntries(requiredHeaders), null, 2)},${body === undefined ? "" : `\n  body: JSON.stringify(${JSON.stringify(body, null, 2)}),`}\n});`;
  }
  if (language === "python") {
    return `response = requests.${endpoint.method}(${JSON.stringify(url)}${body === undefined ? "" : `, json=${JSON.stringify(body)}`})`;
  }
  if (language === "go") {
    return [
      `request, err := http.NewRequest(${JSON.stringify(endpoint.method.toUpperCase())}, ${JSON.stringify(url)}, ${body === undefined ? "nil" : `strings.NewReader(${JSON.stringify(JSON.stringify(body))})`})`,
      "if err != nil { panic(err) }",
      ...(body === undefined
        ? []
        : ['request.Header.Set("content-type", "application/json")']),
      "response, err := http.DefaultClient.Do(request)",
      "if err != nil { panic(err) }",
      "defer response.Body.Close()",
    ].join("\n");
  }
  return [
    `curl -X ${endpoint.method.toUpperCase()} ${JSON.stringify(url)}`,
    ...requiredHeaders.map(
      ([name, value]) => `  -H ${JSON.stringify(`${name}: ${value}`)}`
    ),
    ...(body === undefined
      ? []
      : [`  -d ${JSON.stringify(JSON.stringify(body))}`]),
  ].join(" \\\n");
}

async function loadOpenApiText(
  input: string,
  options: { fetch?: typeof fetch; cwd?: string }
): Promise<string> {
  if (/^https?:\/\//.test(input)) {
    const response = await (options.fetch ?? fetch)(input);
    if (!response.ok) {
      throw new Error(`Failed to load OpenAPI document (${response.status})`);
    }
    return response.text();
  }
  if (
    !input.includes("\n") &&
    !input.trimStart().startsWith("[") &&
    !input.trimStart().startsWith("{")
  ) {
    const [{ readFile }, path] = await Promise.all([
      import("node:fs/promises"),
      import("node:path"),
    ]);
    return readFile(path.resolve(options.cwd ?? process.cwd(), input), "utf8");
  }
  return input;
}

async function bundleReferences(
  value: unknown,
  root: unknown,
  base: string | undefined,
  options: { fetch?: typeof fetch; cwd?: string },
  cache: Map<string, unknown>,
  active: Set<string>
): Promise<unknown> {
  if (Array.isArray(value)) {
    return Promise.all(
      value.map((item) =>
        bundleReferences(item, root, base, options, cache, active)
      )
    );
  }
  if (!value || typeof value !== "object") {
    return value;
  }
  const record = value as Record<string, unknown>;
  if (typeof record["$ref"] === "string") {
    const reference = record["$ref"];
    if (active.has(reference)) {
      return value;
    }
    const nextActive = new Set(active).add(reference);
    if (reference.startsWith("#")) {
      const target = resolvePointer(root, reference);
      return bundleReferences(
        { ...(target as object), ...record, $ref: undefined },
        root,
        base,
        options,
        cache,
        nextActive
      );
    }
    const [location, fragment = ""] = reference.split("#", 2);
    const resolvedLocation = resolveReferenceLocation(base, location);
    let external = cache.get(resolvedLocation);
    if (!external) {
      external = await loadOpenApiDocument(resolvedLocation, options);
      cache.set(resolvedLocation, external);
    }
    const target = fragment
      ? resolvePointer(external, `#${fragment}`)
      : external;
    return bundleReferences(
      { ...(target as object), ...record, $ref: undefined },
      external,
      resolvedLocation,
      options,
      cache,
      nextActive
    );
  }
  return Object.fromEntries(
    await Promise.all(
      Object.entries(record).map(async ([key, item]) => [
        key,
        await bundleReferences(item, root, base, options, cache, active),
      ])
    )
  );
}

function resolvePointer(document: unknown, pointer: string): unknown {
  if (pointer === "#" || pointer === "") {
    return document;
  }
  return pointer
    .replace(/^#\//, "")
    .split("/")
    .map((part) => part.replaceAll(/~1/g, "/").replaceAll(/~0/g, "~"))
    .reduce<unknown>(
      (current, key) => (current as Record<string, unknown>)[key],
      document
    );
}

function resolveReferenceLocation(
  base: string | undefined,
  location: string
): string {
  if (/^https?:\/\//.test(location)) {
    return location;
  }
  if (base && /^https?:\/\//.test(base)) {
    return new URL(location, base).toString();
  }
  if (!base) {
    return location;
  }
  const slash = Math.max(base.lastIndexOf("/"), base.lastIndexOf("\\"));
  return `${base.slice(0, slash + 1)}${location}`;
}

function encodeBase64(value: string): string {
  return btoa(value);
}

@Component({
  host: { class: "ngxdocs-openapi" },
  imports: [JsonSchemaView],
  selector: "ngxdocs-openapi-reference",
  styles: `
    :host {
      display: grid;
      grid-template-columns: 18rem minmax(0, 1fr);
      gap: 2rem;
    }
    .ngxdocs-openapi-header {
      grid-column: 1/-1;
    }
    .ngxdocs-openapi-nav {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }
    .ngxdocs-openapi-nav section {
      display: grid;
      gap: 0.35rem;
    }
    .ngxdocs-openapi-nav section > strong {
      padding: 0.6rem 0.2rem 0.15rem;
      color: var(--fg-muted);
      font-size: 0.72rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
    .ngxdocs-openapi-nav button {
      display: flex;
      gap: 0.6rem;
      text-align: left;
      padding: 0.6rem;
      border: 1px solid var(--border);
      border-radius: 0.5rem;
    }
    .ngxdocs-openapi-nav button[data-active="true"] {
      border-color: var(--brand);
      background: var(--bg-subtle);
    }
    [data-method] {
      font-weight: 700;
      font-size: 0.72rem;
      color: var(--brand);
    }
    .ngxdocs-endpoint-title {
      display: flex;
      gap: 0.75rem;
    }
    .ngxdocs-table-scroll {
      overflow: auto;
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
    .ngxdocs-response {
      display: flex;
      gap: 1rem;
      border-top: 1px solid var(--border);
      padding: 0.65rem 0;
    }
    .ngxdocs-send {
      margin-block: 0.75rem;
      border-radius: 0.45rem;
      padding: 0.55rem 0.8rem;
      background: var(--brand);
      color: white;
    }
    .ngxdocs-request-languages {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
      margin-bottom: 0.45rem;
    }
    .ngxdocs-request-languages button {
      padding: 0.3rem 0.55rem;
      border: 1px solid var(--border);
      border-radius: 0.4rem;
      background: var(--bg-elevated);
      color: var(--fg-muted);
      text-transform: capitalize;
    }
    .ngxdocs-request-languages button[data-active="true"] {
      border-color: var(--brand);
      color: var(--brand);
    }
    @media (max-width: 800px) {
      :host {
        grid-template-columns: 1fr;
      }
      .ngxdocs-openapi-header {
        grid-column: auto;
      }
    }
  `,
  template: `
    <header class="ngxdocs-openapi-header">
      <p>OpenAPI {{ document().openapi }}</p>
      <h1>{{ document().info.title }}</h1>
      <span>v{{ document().info.version }}</span>
      @if (document().info.description) {
        <p>{{ document().info.description }}</p>
      }
    </header>
    <nav aria-label="API endpoints" class="ngxdocs-openapi-nav">
      @for (group of endpointGroups(); track group.label) {
        <section>
          <strong>{{ group.label }}</strong>
          @for (
            endpoint of group.endpoints;
            track endpoint.method + endpoint.path
          ) {
            <button
              type="button"
              (click)="selectEndpoint(endpoint)"
              [attr.data-active]="activeEndpoint() === endpoint"
            >
              <span [attr.data-method]="endpoint.method">{{
                endpoint.method.toUpperCase()
              }}</span>
              <code>{{ endpoint.path }}</code>
            </button>
          }
        </section>
      }
    </nav>
    @if (activeEndpoint(); as endpoint) {
      <article class="ngxdocs-endpoint">
        <div class="ngxdocs-endpoint-title">
          <span [attr.data-method]="endpoint.method">{{
            endpoint.method.toUpperCase()
          }}</span>
          <code>{{ endpoint.path }}</code>
        </div>
        <h2>
          {{ endpoint.operation.summary || endpoint.operation.operationId }}
        </h2>
        <p>{{ endpoint.operation.description }}</p>
        @if (endpoint.parameters.length) {
          <h3>Parameters</h3>
          <div class="ngxdocs-table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>In</th>
                  <th>Type</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                @for (
                  parameter of endpoint.parameters;
                  track parameter.in + parameter.name
                ) {
                  <tr>
                    <td>
                      <code>{{ parameter.name }}</code>
                      @if (parameter.required) {
                        *
                      }
                    </td>
                    <td>{{ parameter.in }}</td>
                    <td>
                      <code>{{ parameter.schema?.type || "any" }}</code>
                    </td>
                    <td>{{ parameter.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
        <h3>Request example</h3>
        <div
          class="ngxdocs-request-languages"
          aria-label="Request example language"
        >
          @for (language of sampleLanguages; track language) {
            <button
              type="button"
              [attr.data-active]="sampleLanguage() === language"
              (click)="sampleLanguage.set(language)"
            >
              {{ language === "javascript" ? "TypeScript" : language }}
            </button>
          }
        </div>
        <pre><code>{{ requestSample() }}</code></pre>
        @if (securitySchemes().length) {
          <h3>Authorization</h3>
          @for (scheme of securitySchemes(); track scheme[0]) {
            <label>
              {{ scheme[0] }}
              <input
                [type]="
                  scheme[1].type === 'http' && scheme[1].scheme === 'basic'
                    ? 'text'
                    : 'password'
                "
                [value]="
                  auth()[scheme[0]]?.token || auth()[scheme[0]]?.value || ''
                "
                (input)="setAuth(scheme[0], $any($event.target).value)"
              />
            </label>
          }
        }
        <button
          type="button"
          class="ngxdocs-send"
          (click)="send()"
          [disabled]="sending()"
        >
          {{ sending() ? "Sending…" : "Send" }}
        </button>
        @if (playgroundResult()) {
          <pre><code>{{ playgroundResult() }}</code></pre>
        }
        @if (responseEntries(endpoint).length) {
          <h3>Responses</h3>
          @for (response of responseEntries(endpoint); track response[0]) {
            <div class="ngxdocs-response">
              <code>{{ response[0] }}</code
              ><span>{{ response[1].description }}</span>
            </div>
            @if (responseSchema(response[1]); as schema) {
              <ngxdocs-json-schema
                [schema]="schema"
                [document]="schemaDocument()"
                [title]="'Response ' + response[0]"
              />
            }
          }
        }
      </article>
    }
  `,
})
export class OpenApiReference {
  readonly document = input.required<OpenApiDocument>();
  readonly selected = signal(0);
  readonly auth = signal<Record<string, OpenApiAuthValue>>({});
  readonly sending = signal(false);
  readonly playgroundResult = signal("");
  readonly endpoints = computed(() => getOpenApiEndpoints(this.document()));
  readonly endpointGroups = computed(() =>
    groupOpenApiEndpoints(this.endpoints())
  );
  readonly activeEndpoint = computed(() => this.endpoints()[this.selected()]);
  readonly sampleLanguages = ["curl", "javascript", "python", "go"] as const;
  readonly sampleLanguage =
    signal<(typeof this.sampleLanguages)[number]>("curl");
  readonly requestSample = computed(() => {
    const endpoint = this.activeEndpoint();
    if (!endpoint) {
      return "";
    }
    return generateRequestSample(
      endpoint,
      this.document().servers?.[0]?.url ?? "https://api.example.com",
      this.sampleLanguage()
    );
  });
  readonly securitySchemes = computed(() =>
    Object.entries(this.document().components?.securitySchemes ?? {})
  );

  setAuth(name: string, value: string): void {
    this.auth.update((current) => ({
      ...current,
      [name]: { token: value, value },
    }));
  }

  selectEndpoint(endpoint: OpenApiEndpoint): void {
    const index = this.endpoints().indexOf(endpoint);
    if (index !== -1) {
      this.selected.set(index);
    }
  }

  async send(): Promise<void> {
    const endpoint = this.activeEndpoint();
    if (!endpoint) {
      return;
    }
    this.sending.set(true);
    try {
      const request = createOpenApiRequest(
        this.document(),
        endpoint,
        this.document().servers?.[0]?.url ?? location.origin,
        { auth: this.auth() }
      );
      this.playgroundResult.set(
        JSON.stringify(await executeOpenApiRequest(request), null, 2)
      );
    } catch (error) {
      this.playgroundResult.set(
        JSON.stringify(
          { error: error instanceof Error ? error.message : String(error) },
          null,
          2
        )
      );
    } finally {
      this.sending.set(false);
    }
  }

  responseEntries(endpoint: OpenApiEndpoint) {
    return Object.entries(endpoint.operation.responses ?? {});
  }

  responseSchema(response: NonNullable<OpenApiOperation["responses"]>[string]) {
    return response.content?.["application/json"]?.schema;
  }

  schemaDocument(): JsonSchema {
    return this.document() as unknown as JsonSchema;
  }
}

function endpointToMarkdown(
  endpoint: OpenApiEndpoint,
  document: OpenApiDocument
): string {
  const sample = generateRequestSample(
    endpoint,
    document.servers?.[0]?.url ?? "https://api.example.com"
  );
  return `# ${endpoint.operation.summary || endpoint.operation.operationId || endpoint.path}\n\n${endpoint.operation.description ?? ""}\n\n\`${endpoint.method.toUpperCase()} ${endpoint.path}\`\n\n## Request\n\n\`\`\`bash\n${sample}\n\`\`\``;
}

function slugify(value: string): string {
  return value
    .replaceAll(/([a-z])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-|-$/g, "");
}
