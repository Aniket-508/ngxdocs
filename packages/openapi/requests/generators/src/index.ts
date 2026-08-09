export interface RequestParameter {
  value: string;
  values?: string[];
}
export interface RequestData {
  method: string;
  url: string;
  path: Record<string, RequestParameter>;
  query: Record<string, { values: string[] }>;
  header: Record<string, RequestParameter>;
  cookie: Record<string, RequestParameter>;
  body?: unknown;
  bodyMediaType?: string;
}

export interface CodeUsageGenerator {
  label: string;
  lang: string;
  generate(data: RequestData, context?: { custom?: unknown }): string;
}

export class CodeUsageGeneratorRegistry {
  private readonly generators = new Map<string, CodeUsageGenerator>();
  constructor(inherit?: CodeUsageGeneratorRegistry) {
    for (const [name, generator] of inherit?.entries() ?? []) {
      this.generators.set(name, generator);
    }
  }
  add(name: string, generator: CodeUsageGenerator): this {
    this.generators.set(name, generator);
    return this;
  }
  get(name: string): CodeUsageGenerator | undefined {
    return this.generators.get(name);
  }
  entries() {
    return this.generators.entries();
  }
  generate(name: string, data: RequestData): string {
    const generator = this.get(name);
    if (!generator) {
      throw new Error(`Unknown request generator: ${name}`);
    }
    return generator.generate(data);
  }
}

export function createCodeUsageGeneratorRegistry(
  inherit?: CodeUsageGeneratorRegistry
) {
  return new CodeUsageGeneratorRegistry(inherit);
}

export function pathnameFromRequest(
  pathname: string,
  data: Pick<RequestData, "path" | "query">
): string {
  for (const [key, parameter] of Object.entries(data.path)) {
    pathname = pathname.replace(
      `{${key}}`,
      encodeURIComponent(parameter.value)
    );
  }
  const url = new URL(pathname, "https://ngxdocs.invalid");
  for (const [key, parameter] of Object.entries(data.query)) {
    url.searchParams.delete(key);
    for (const value of parameter.values) {
      url.searchParams.append(key, value);
    }
  }
  return `${url.pathname}${url.search}`;
}

export function requestHeaders(data: RequestData): Record<string, string> {
  const headers = Object.fromEntries(
    Object.entries(data.header).map(([key, value]) => [key, value.value])
  );
  if (Object.keys(data.cookie).length) {
    headers["cookie"] = Object.entries(data.cookie)
      .map(([key, value]) => `${key}=${value.value}`)
      .join("; ");
  }
  if (data.bodyMediaType) {
    headers["content-type"] = data.bodyMediaType;
  }
  return headers;
}
