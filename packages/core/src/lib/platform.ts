import FlexSearch from "flexsearch";

export interface FlexSearchRecord {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
  readonly content: string;
  readonly url: string;
  readonly locale?: string;
  readonly tags?: readonly string[];
}

export interface FlexSearchHit extends FlexSearchRecord {
  readonly score: number;
}

export interface SerializedFlexSearchIndex {
  readonly version: 1;
  readonly raw: Readonly<Record<string, string>>;
}

export interface NativeFlexSearchIndex {
  add(record: FlexSearchRecord): void;
  search(
    query: string,
    options?: { limit?: number; tag?: string; locale?: string }
  ): Promise<FlexSearchHit[]>;
  export(): Promise<SerializedFlexSearchIndex>;
  import(data: SerializedFlexSearchIndex): Promise<void>;
}

interface FlexDocument {
  add(id: string, value: Record<string, unknown>): void;
  get(id: string): FlexSearchRecord | undefined;
  searchAsync(
    query: string,
    options: Record<string, unknown>
  ): Promise<
    {
      field: string;
      result: (string | number | { id: string | number })[];
    }[]
  >;
  export(callback: (key: string, data: string) => void): Promise<void> | void;
  import(key: string, data: string): Promise<void> | void;
}

export function createNativeFlexSearchIndex(
  options: {
    tokenize?: "strict" | "forward" | "reverse" | "full";
    encoder?: "latin" | "cjk";
  } = {}
): NativeFlexSearchIndex {
  const charset =
    options.encoder === "cjk"
      ? FlexSearch.Charset.CJK
      : FlexSearch.Charset.LatinBalance;
  const index = new FlexSearch.Document({
    document: {
      id: "id",
      index: ["title", "description", "content"],
      store: true,
      tag: ["tags", "locale"],
    },
    encoder: charset,
    tokenize: options.tokenize ?? "full",
  }) as unknown as FlexDocument;
  return {
    add(record) {
      index.add(record.id, { ...record, tags: [...(record.tags ?? [])] });
    },
    async export() {
      const raw: Record<string, string> = {};
      await index.export((key, data) => {
        raw[key] = data;
      });
      return { raw, version: 1 };
    },
    async import(data) {
      if (data.version !== 1) {
        throw new Error(`Unsupported FlexSearch snapshot v${data.version}`);
      }
      for (const [key, value] of Object.entries(data.raw)) {
        await index.import(key, value);
      }
    },
    async search(query, searchOptions = {}) {
      const tag = {
        ...(searchOptions.tag ? { tags: searchOptions.tag } : {}),
        ...(searchOptions.locale ? { locale: searchOptions.locale } : {}),
      };
      const groups = await index.searchAsync(query, {
        enrich: true,
        limit: searchOptions.limit ?? 20,
        ...(Object.keys(tag).length ? { tag } : {}),
      });
      const seen = new Set<string>();
      const hits: FlexSearchHit[] = [];
      for (const [groupIndex, group] of groups.entries()) {
        for (const entry of group.result) {
          const id = String(typeof entry === "object" ? entry.id : entry);
          if (seen.has(id)) {
            continue;
          }
          const record = index.get(id);
          if (!record) {
            continue;
          }
          seen.add(id);
          hits.push({ ...record, score: groups.length - groupIndex });
        }
      }
      return hits.slice(0, searchOptions.limit ?? 20);
    },
  };
}

export interface OgImageOptions {
  readonly title: string;
  readonly description?: string;
  readonly siteName?: string;
  readonly path?: string;
  readonly accent?: string;
  readonly accentSecondary?: string;
  readonly background?: string;
  readonly foreground?: string;
  readonly muted?: string;
  readonly width?: number;
  readonly height?: number;
}

export type OgImageElementChild = OgImageElement | string | number | null;

/**
 * Renderer-neutral element shape understood by Satori, Takumi, and other
 * React-element-compatible image renderers. It deliberately avoids a React
 * dependency so Angular applications can generate social cards server-side.
 */
export interface OgImageElement {
  readonly type: string;
  readonly props: {
    readonly children?: OgImageElementChild | readonly OgImageElementChild[];
    readonly style?: Readonly<Record<string, string | number>>;
    readonly [key: string]: unknown;
  };
}

export function createOgImageElement(options: OgImageOptions): OgImageElement {
  const accent = options.accent ?? "#e40035";
  const accentSecondary = options.accentSecondary ?? "#6c00f5";
  const background = options.background ?? "#09090b";
  const foreground = options.foreground ?? "#fafafa";
  const muted = options.muted ?? "#a1a1aa";
  const titleSize = options.title.length > 54 ? 58 : 68;

  const element = (
    type: string,
    props: OgImageElement["props"]
  ): OgImageElement => ({ props, type });

  return element("div", {
    children: [
      element("div", {
        style: {
          background: `radial-gradient(circle, ${accentSecondary}66 0%, transparent 68%)`,
          height: 620,
          position: "absolute",
          right: -180,
          top: -270,
          width: 620,
        },
      }),
      element("div", {
        style: {
          background: `radial-gradient(circle, ${accent}40 0%, transparent 70%)`,
          bottom: -320,
          height: 620,
          left: -180,
          position: "absolute",
          width: 620,
        },
      }),
      element("div", {
        children: [
          element("div", {
            children: "N",
            style: {
              alignItems: "center",
              background: `linear-gradient(135deg, ${accent} 0%, ${accentSecondary} 100%)`,
              borderRadius: 16,
              color: "#ffffff",
              display: "flex",
              fontSize: 30,
              fontWeight: 800,
              height: 58,
              justifyContent: "center",
              width: 58,
            },
          }),
          element("div", {
            children: options.siteName ?? "Ngxdocs",
            style: {
              color: foreground,
              fontSize: 30,
              fontWeight: 700,
              letterSpacing: -0.8,
            },
          }),
        ],
        style: {
          alignItems: "center",
          display: "flex",
          gap: 18,
        },
      }),
      element("div", {
        children: [
          element("div", {
            children: options.title,
            style: {
              color: foreground,
              display: "flex",
              fontSize: titleSize,
              fontWeight: 700,
              letterSpacing: -2.8,
              lineHeight: 1.06,
              maxWidth: 1000,
            },
          }),
          options.description
            ? element("div", {
                children: options.description,
                style: {
                  color: muted,
                  display: "flex",
                  fontSize: 28,
                  fontWeight: 400,
                  lineHeight: 1.42,
                  maxWidth: 940,
                },
              })
            : null,
        ],
        style: {
          display: "flex",
          flex: 1,
          flexDirection: "column",
          gap: 24,
          justifyContent: "center",
          paddingBottom: 12,
          paddingTop: 24,
        },
      }),
      element("div", {
        children: [
          element("div", {
            children: options.path ?? "ngxdocs.dev",
            style: { color: muted, fontSize: 22, fontWeight: 500 },
          }),
          element("div", {
            style: {
              background: `linear-gradient(90deg, ${accent} 0%, ${accentSecondary} 100%)`,
              borderRadius: 999,
              height: 6,
              width: 190,
            },
          }),
        ],
        style: {
          alignItems: "center",
          display: "flex",
          justifyContent: "space-between",
        },
      }),
    ],
    style: {
      background,
      display: "flex",
      flexDirection: "column",
      height: "100%",
      overflow: "hidden",
      padding: "62px 72px 54px",
      position: "relative",
      width: "100%",
    },
  });
}

export function generateOgSvg(options: OgImageOptions): string {
  const width = options.width ?? 1200;
  const height = options.height ?? 630;
  const accent = options.accent ?? "#c30f2e";
  const background = options.background ?? "#09090b";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="100%" height="100%" fill="${escapeXml(background)}"/>
  <rect x="72" y="76" width="10" height="${height - 152}" rx="5" fill="${escapeXml(accent)}"/>
  <text x="112" y="150" fill="${escapeXml(accent)}" font-family="ui-sans-serif,system-ui" font-size="30" font-weight="700">${escapeXml(options.siteName ?? "Ngxdocs")}</text>
  <foreignObject x="112" y="190" width="${width - 184}" height="${height - 250}"><div xmlns="http://www.w3.org/1999/xhtml" style="color:white;font:700 64px/1.08 ui-sans-serif,system-ui;display:flex;flex-direction:column;gap:28px"><div>${escapeXml(options.title)}</div>${options.description ? `<div style="color:#a1a1aa;font:400 30px/1.4 ui-sans-serif,system-ui">${escapeXml(options.description)}</div>` : ""}</div></foreignObject>
</svg>`;
}

export function generateOgImageResponse(options: OgImageOptions): Response {
  return new Response(generateOgSvg(options), {
    headers: {
      "cache-control": "public, max-age=31536000, immutable",
      "content-type": "image/svg+xml; charset=utf-8",
    },
  });
}

export interface RepositoryMetadata {
  readonly provider: "github";
  readonly owner: string;
  readonly repository: string;
  readonly url: string;
  readonly defaultBranch: string;
  readonly stars: number;
  readonly forks: number;
  readonly issues: number;
  readonly description?: string;
  readonly license?: string;
}

export async function fetchRepositoryMetadata(
  repository: string,
  options: { fetch?: typeof fetch; token?: string; apiUrl?: string } = {}
): Promise<RepositoryMetadata> {
  const { owner, name } = parseGitHubRepository(repository);
  const response = await (options.fetch ?? fetch)(
    `${options.apiUrl ?? "https://api.github.com"}/repos/${owner}/${name}`,
    {
      headers: {
        accept: "application/vnd.github+json",
        ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
      },
    }
  );
  if (!response.ok) {
    throw new Error(`Repository metadata request failed (${response.status})`);
  }
  const data = (await response.json()) as Record<string, unknown>;
  return {
    defaultBranch: String(data["default_branch"] ?? "main"),
    description:
      typeof data["description"] === "string" ? data["description"] : undefined,
    forks: Number(data["forks_count"] ?? 0),
    issues: Number(data["open_issues_count"] ?? 0),
    license:
      data["license"] && typeof data["license"] === "object"
        ? String(
            (data["license"] as Record<string, unknown>)["spdx_id"] ?? ""
          ) || undefined
        : undefined,
    owner,
    provider: "github",
    repository: name,
    stars: Number(data["stargazers_count"] ?? 0),
    url: String(data["html_url"] ?? `https://github.com/${owner}/${name}`),
  };
}

export function repositoryFileUrl(
  repository: string,
  file: string,
  options: { branch?: string; action?: "blob" | "edit" } = {}
): string {
  const { owner, name } = parseGitHubRepository(repository);
  const path = file.replace(/^\/+/, "");
  return `https://github.com/${owner}/${name}/${options.action ?? "blob"}/${options.branch ?? "main"}/${path}`;
}

export interface HeadlessDisclosureState {
  readonly expanded: boolean;
  toggle(): HeadlessDisclosureState;
  open(): HeadlessDisclosureState;
  close(): HeadlessDisclosureState;
}

export function createDisclosureState(
  expanded = false
): HeadlessDisclosureState {
  const create = (value: boolean): HeadlessDisclosureState => ({
    close: () => create(false),
    expanded: value,
    open: () => create(true),
    toggle: () => create(!value),
  });
  return create(expanded);
}

export interface HeadlessRovingFocusState {
  readonly active: number;
  readonly count: number;
  move(offset: number): HeadlessRovingFocusState;
  select(index: number): HeadlessRovingFocusState;
}

export function createRovingFocusState(
  count: number,
  active = 0
): HeadlessRovingFocusState {
  const create = (index: number): HeadlessRovingFocusState => ({
    active: count ? (index + count) % count : 0,
    count,
    move: (offset) => create(index + offset),
    select: (next) => create(Math.max(0, Math.min(count - 1, next))),
  });
  return create(active);
}

function parseGitHubRepository(value: string): { owner: string; name: string } {
  const normalized = value
    .replace(/^https?:\/\/github\.com\//, "")
    .replace(/\.git$/, "")
    .replaceAll(/^\/+|\/+$/g, "");
  const [owner, name] = normalized.split("/");
  if (!owner || !name) {
    throw new Error(`Invalid GitHub repository: ${value}`);
  }
  return { name, owner };
}

function escapeXml(value: string): string {
  const entities: Record<string, string> = {
    '"': "&quot;",
    "&": "&amp;",
    "'": "&apos;",
    "<": "&lt;",
    ">": "&gt;",
  };
  return value.replaceAll(/[&<>"']/g, (character) => entities[character]);
}
