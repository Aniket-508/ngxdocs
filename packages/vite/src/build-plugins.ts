import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, extname, posix, relative, resolve } from "node:path";

import { escapeXml, normalizePath, walkFiles } from "@ngxdocs/shared";
import type { Plugin } from "vite";

const HREF_PATTERN = /\bhref="(\/[^"#?]*)[^"]*"/g;
const SRC_PATTERN = /\bsrc="(\/[^"#?]*)[^"]*"/g;

export interface BrokenLinksOptions {
  distDir: string;
  maxReported?: number;
}

export interface CopyMarkdownEntry {
  src: string;
  dst: string;
  frontmatterTitle?: string;
}

export interface CopyMarkdownOptions {
  entries: readonly CopyMarkdownEntry[];
}

export interface LlmsTxtOptions {
  siteUrl: string;
  siteName: string;
  contentDir: string;
  distDir: string;
  docsRootSlug?: string;
  skipLocales?: readonly string[];
}

export interface SitemapOptions {
  siteUrl: string;
  contentDir: string;
  distDir: string;
  defaultLocale?: string;
  docsRootSlug?: string;
  extraPaths?: readonly string[];
  locales?: readonly string[];
}

export interface RobotsTxtOptions {
  siteUrl: string;
  distDir: string;
  sitemapPath?: string;
  host?: string;
  groups?: readonly {
    userAgent: string;
    allow?: readonly string[];
    disallow?: readonly string[];
  }[];
}

export interface RssOptions {
  siteUrl: string;
  siteName: string;
  siteDescription: string;
  contentDir: string;
  distDir: string;
  defaultLocale?: string;
  docsRootSlug?: string;
  locales?: readonly string[];
  limit?: number;
}

export interface HeadersOptions {
  distDir: string;
  headers?: readonly {
    path: string;
    values: Readonly<Record<string, string>>;
  }[];
}

export interface RedirectEntry {
  from: string;
  to: string;
  status?: 301 | 302 | 307 | 308;
  force?: boolean;
}

export interface RedirectsOptions {
  distDir: string;
  entries: readonly RedirectEntry[];
}

export interface AgentManifestOptions {
  siteUrl: string;
  siteName: string;
  siteDescription?: string;
  contentDir: string;
  distDir: string;
  basePath?: string;
  docsRootSlug?: string;
  locales?: readonly string[];
  defaultLocale?: string;
  mcpEndpoint?: string;
}

export interface ImageOptimizationOptions {
  sourceDir: string;
  distDir: string;
  outputDir?: string;
  formats?: readonly ("webp" | "avif" | "png" | "jpeg")[];
  sizes?: readonly number[];
  quality?: number;
}

export function brokenLinksPlugin(options: BrokenLinksOptions): Plugin {
  const { distDir, maxReported = 30 } = options;
  return {
    apply: "build",
    async closeBundle() {
      let files: string[];
      try {
        files = await walkFiles(distDir, { extensions: ["html"] });
      } catch {
        this.warn("broken-links: dist not found, skipping");
        return;
      }
      const broken: { file: string; href: string }[] = [];
      for (const file of files) {
        const html = await readFile(file, "utf8");
        for (const pattern of [HREF_PATTERN, SRC_PATTERN]) {
          pattern.lastIndex = 0;
          let match: RegExpExecArray | null;
          while ((match = pattern.exec(html))) {
            if (!(await targetExists(distDir, match[1]))) {
              broken.push({
                file: normalizePath(relative(distDir, file)),
                href: match[1],
              });
            }
          }
        }
      }
      if (broken.length > 0) {
        const summary = broken
          .slice(0, maxReported)
          .map(({ file, href }) => `  ${file}: ${href}`)
          .join("\n");
        const more =
          broken.length > maxReported
            ? `\n  ... and ${broken.length - maxReported} more`
            : "";
        this.error(
          `broken-links: ${broken.length} broken internal link(s):\n${summary}${more}`
        );
      }
      this.info(`broken-links: ${broken.length} broken links`);
    },
    name: "ngxdocs:broken-links",
  };
}

export function copyMarkdownPlugin(options: CopyMarkdownOptions): Plugin {
  const sync = async () => {
    for (const entry of options.entries) {
      const body = await readFile(entry.src, "utf8");
      const output = entry.frontmatterTitle
        ? `---\ntitle: ${entry.frontmatterTitle}\n---\n\n${body}`
        : body;
      await mkdir(dirname(entry.dst), { recursive: true });
      await writeFile(entry.dst, output, "utf8");
    }
  };
  return {
    buildStart: sync,
    configureServer(server) {
      const sources = options.entries.map(({ src }) => src);
      server.watcher.add(sources);
      server.watcher.on("change", (file) => {
        if (sources.includes(file)) {
          void sync();
        }
      });
      return sync();
    },
    name: "ngxdocs:copy-markdown",
  };
}

export function llmsTxtPlugin(options: LlmsTxtOptions): Plugin {
  const docUrl = (slug: string) =>
    new URL(
      documentationPath(slug, options.docsRootSlug),
      `${options.siteUrl.replace(/\/$/, "")}/`
    ).href;
  return {
    apply: "build",
    async closeBundle() {
      const skip = new Set(options.skipLocales ?? []);
      const docs = [] as {
        slug: string;
        title: string;
        description?: string;
        body: string;
      }[];
      for (const file of await walkFiles(options.contentDir, {
        extensions: ["md", "mdx"],
      })) {
        const slug = normalizePath(relative(options.contentDir, file)).replace(
          /\.mdx?$/,
          ""
        );
        if (skip.has(slug.split("/")[0])) {
          continue;
        }
        const parsed = stripFrontmatter(await readFile(file, "utf8"));
        docs.push({
          body: parsed.body,
          description: parsed.description,
          slug,
          title: parsed.title ?? slug,
        });
      }
      docs.sort((a, b) => a.slug.localeCompare(b.slug));
      await mkdir(options.distDir, { recursive: true });
      const index = docs
        .map(
          (doc) =>
            `- [${doc.title}](${docUrl(doc.slug)}): ${doc.description ?? doc.title}`
        )
        .join("\n");
      await writeFile(
        resolve(options.distDir, "llms.txt"),
        `# ${options.siteName}\n\n## Docs\n\n${index}\n`
      );
      const full = docs
        .map(
          (doc) =>
            `# ${doc.title}\n\nURL: ${docUrl(doc.slug)}\n\n${doc.body.trim()}`
        )
        .join("\n---\n\n");
      await writeFile(resolve(options.distDir, "llms-full.txt"), full);

      const sections = new Map<string, typeof docs>();
      for (const doc of docs) {
        const section = doc.slug.split("/")[0];
        const found = sections.get(section);
        if (found) {
          found.push(doc);
        } else {
          sections.set(section, [doc]);
        }
      }
      let sectionCount = 0;
      for (const [section, sectionDocs] of sections) {
        if (sectionDocs.length < 2) {
          continue;
        }
        const entries = sectionDocs
          .map(
            (doc) =>
              `- [${doc.title}](${docUrl(doc.slug)}): ${doc.description ?? doc.title}`
          )
          .join("\n");
        const output = resolve(options.distDir, "docs", section, "llms.txt");
        await mkdir(dirname(output), { recursive: true });
        await writeFile(
          output,
          `# ${options.siteName}\n\n## ${section}\n\n${entries}\n`
        );
        sectionCount++;
      }
      this.info(
        `llms.txt: indexed ${docs.length} docs, ${sectionCount} section indexes`
      );
    },
    name: "ngxdocs:llms-txt",
  };
}

export function sitemapPlugin(options: SitemapOptions): Plugin {
  const defaultLocale = options.defaultLocale ?? "en";
  const locales = options.locales ?? [];
  const localeSet = new Set(locales);
  const url = (locale: string, slug: string) =>
    new URL(
      `${locale === defaultLocale ? "" : `/${locale}`}${documentationPath(
        slug,
        options.docsRootSlug
      )}`,
      `${options.siteUrl.replace(/\/$/, "")}/`
    ).href;
  return {
    apply: "build",
    async closeBundle() {
      const entries = new Map<string, Map<string, string>>();
      for (const file of await walkFiles(options.contentDir, {
        extensions: ["md", "mdx"],
      })) {
        const relativePath = normalizePath(
          relative(options.contentDir, file)
        ).replace(/\.mdx?$/, "");
        const parts = relativePath.split("/");
        const locale = localeSet.has(parts[0]) ? parts.shift()! : defaultLocale;
        const slug = normalizeDocumentationSlug(parts.join("/"));
        if (!slug) {
          continue;
        }
        const found = entries.get(slug) ?? new Map<string, string>();
        found.set(locale, (await stat(file)).mtime.toISOString());
        entries.set(slug, found);
      }
      const urls: string[] = [];
      for (const [slug, found] of entries) {
        const ordered = [
          ...(found.has(defaultLocale) ? [defaultLocale] : []),
          ...locales.filter((locale) => found.has(locale)),
        ];
        for (const locale of ordered) {
          const lastmod = found.get(locale);
          if (!lastmod) {
            continue;
          }
          const alternates = [
            ...ordered.map(
              (alternate) =>
                `    <xhtml:link rel="alternate" hreflang="${escapeXml(alternate)}" href="${escapeXml(url(alternate, slug))}"/>`
            ),
            ...(found.has(defaultLocale)
              ? [
                  `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(url(defaultLocale, slug))}"/>`,
                ]
              : []),
          ].join("\n");
          urls.push(
            `  <url>\n    <loc>${escapeXml(url(locale, slug))}</loc>\n    <lastmod>${escapeXml(lastmod)}</lastmod>\n${alternates}\n  </url>`
          );
        }
      }
      for (const path of options.extraPaths ?? ["/"]) {
        const { href } = new URL(
          path,
          `${options.siteUrl.replace(/\/$/, "")}/`
        );
        urls.unshift(
          `  <url>\n    <loc>${escapeXml(href)}</loc>\n    <xhtml:link rel="alternate" hreflang="${escapeXml(defaultLocale)}" href="${escapeXml(href)}"/>\n    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(href)}"/>\n  </url>`
        );
      }
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`;
      await mkdir(options.distDir, { recursive: true });
      await writeFile(resolve(options.distDir, "sitemap.xml"), xml);
      this.info(`sitemap.xml: ${entries.size} docs, ${urls.length} URLs`);
    },
    name: "ngxdocs:sitemap",
  };
}

export function robotsTxtPlugin(options: RobotsTxtOptions): Plugin {
  return {
    apply: "build",
    async closeBundle() {
      const groups = options.groups ?? [{ allow: ["/"], userAgent: "*" }];
      const lines = groups.flatMap((group) => [
        `User-agent: ${group.userAgent}`,
        ...(group.allow ?? []).map((path) => `Allow: ${path}`),
        ...(group.disallow ?? []).map((path) => `Disallow: ${path}`),
        "",
      ]);
      const sitemapUrl = new URL(
        options.sitemapPath ?? "/sitemap.xml",
        `${options.siteUrl.replace(/\/$/, "")}/`
      ).href;
      if (options.host) {
        lines.push(`Host: ${options.host}`);
      }
      lines.push(`Sitemap: ${sitemapUrl}`, "");
      await mkdir(options.distDir, { recursive: true });
      await writeFile(resolve(options.distDir, "robots.txt"), lines.join("\n"));
      this.info(`robots.txt: emitted ${groups.length} crawler group(s)`);
    },
    name: "ngxdocs:robots-txt",
  };
}

export function rssPlugin(options: RssOptions): Plugin {
  const defaultLocale = options.defaultLocale ?? "en";
  const locales = new Set(options.locales ?? []);
  return {
    apply: "build",
    async closeBundle() {
      const items = [] as {
        title: string;
        description: string;
        url: string;
        updated: Date;
      }[];
      for (const file of await walkFiles(options.contentDir, {
        extensions: ["md", "mdx"],
      })) {
        const source = normalizePath(
          relative(options.contentDir, file)
        ).replace(/\.mdx?$/, "");
        const segments = source.split("/");
        if (locales.has(segments[0]) && segments[0] !== defaultLocale) {
          continue;
        }
        if (segments[0] === defaultLocale) {
          segments.shift();
        }
        const slug = normalizeDocumentationSlug(segments.join("/"));
        if (!slug) {
          continue;
        }
        const parsed = stripFrontmatter(await readFile(file, "utf8"));
        const url = new URL(
          documentationPath(slug, options.docsRootSlug),
          `${options.siteUrl.replace(/\/$/, "")}/`
        ).href;
        items.push({
          description: parsed.description ?? parsed.title ?? slug,
          title: parsed.title ?? slug,
          updated: (await stat(file)).mtime,
          url,
        });
      }
      items.sort(
        (left, right) => right.updated.getTime() - left.updated.getTime()
      );
      const limited = items.slice(0, options.limit ?? 50);
      const selfUrl = new URL(
        "/rss.xml",
        `${options.siteUrl.replace(/\/$/, "")}/`
      ).href;
      const itemXml = limited
        .map(
          (item) =>
            `    <item>\n      <title>${escapeXml(item.title)}</title>\n      <link>${escapeXml(item.url)}</link>\n      <guid isPermaLink="true">${escapeXml(item.url)}</guid>\n      <description>${escapeXml(item.description)}</description>\n      <pubDate>${item.updated.toUTCString()}</pubDate>\n    </item>`
        )
        .join("\n");
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n    <title>${escapeXml(options.siteName)}</title>\n    <link>${escapeXml(options.siteUrl)}</link>\n    <description>${escapeXml(options.siteDescription)}</description>\n    <language>${escapeXml(defaultLocale)}</language>\n    <atom:link href="${escapeXml(selfUrl)}" rel="self" type="application/rss+xml"/>\n${itemXml}\n  </channel>\n</rss>\n`;
      await mkdir(options.distDir, { recursive: true });
      await writeFile(resolve(options.distDir, "rss.xml"), xml);
      this.info(`rss.xml: emitted ${limited.length} documentation updates`);
    },
    name: "ngxdocs:rss",
  };
}

export function headersPlugin(options: HeadersOptions): Plugin {
  return {
    apply: "build",
    async closeBundle() {
      const groups = options.headers ?? [
        {
          path: "/*",
          values: {
            "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
            "Referrer-Policy": "strict-origin-when-cross-origin",
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options": "DENY",
          },
        },
        {
          path: "/assets/*",
          values: { "Cache-Control": "public, max-age=31536000, immutable" },
        },
        {
          path: "/*.txt",
          values: {
            "Cache-Control": "public, max-age=3600",
            "Content-Type": "text/plain; charset=utf-8",
          },
        },
      ];
      const body = groups
        .flatMap((group) => [
          group.path,
          ...Object.entries(group.values).map(([k, v]) => `  ${k}: ${v}`),
          "",
        ])
        .join("\n");
      await mkdir(options.distDir, { recursive: true });
      await writeFile(resolve(options.distDir, "_headers"), body);
      this.info(`_headers: emitted ${groups.length} route groups`);
    },
    name: "ngxdocs:headers",
  };
}

export function redirectsPlugin(options: RedirectsOptions): Plugin {
  return {
    apply: "build",
    async closeBundle() {
      const body = options.entries
        .map(
          (entry) =>
            `${entry.from}  ${entry.to}  ${entry.status ?? 301}${entry.force ? "!" : ""}`
        )
        .join("\n");
      await mkdir(options.distDir, { recursive: true });
      await writeFile(resolve(options.distDir, "_redirects"), `${body}\n`);
      this.info(`_redirects: emitted ${options.entries.length} redirects`);
    },
    name: "ngxdocs:redirects",
  };
}

export function agentManifestPlugin(options: AgentManifestOptions): Plugin {
  const defaultLocale = options.defaultLocale ?? "en";
  const locales = new Set(options.locales ?? []);
  const basePath = `/${(options.basePath ?? "/docs").replaceAll(/^\/+|\/+$/g, "")}`;
  return {
    apply: "build",
    async closeBundle() {
      const docs = await Promise.all(
        (
          await walkFiles(options.contentDir, { extensions: ["md", "mdx"] })
        ).map(async (file) => {
          const source = normalizePath(relative(options.contentDir, file));
          const parsed = stripFrontmatter(await readFile(file, "utf8"));
          const segments = source.replace(/\.mdx?$/, "").split("/");
          if (segments.at(-1) === "index") {
            segments.pop();
          }
          const locale = locales.has(segments[0])
            ? segments.shift()
            : undefined;
          const slug = segments.join("/");
          const docPath =
            basePath === "/docs"
              ? documentationPath(slug, options.docsRootSlug)
              : `${basePath}/${normalizeDocumentationSlug(slug)}`.replace(
                  /\/$/,
                  ""
                );
          const pathname = `${
            locale && locale !== defaultLocale ? `/${locale}` : ""
          }${docPath}`;
          return {
            title: parsed.title ?? segments.at(-1) ?? options.siteName,
            ...(parsed.description ? { description: parsed.description } : {}),
            url: new URL(pathname, `${options.siteUrl.replace(/\/$/, "")}/`)
              .href,
            lastModified: (await stat(file)).mtime.toISOString(),
          };
        })
      );
      docs.sort((left, right) => left.url.localeCompare(right.url));
      const manifest = {
        name: options.siteName,
        ...(options.siteDescription
          ? { description: options.siteDescription }
          : {}),
        url: options.siteUrl,
        docs,
        navigation: docs.map(({ title, url }) => ({ title, url })),
        tools: options.mcpEndpoint
          ? [
              {
                description: "Search and read this documentation through MCP.",
                endpoint: options.mcpEndpoint,
                name: "documentation_mcp",
              },
            ]
          : [],
      };
      await mkdir(options.distDir, { recursive: true });
      await writeFile(
        resolve(options.distDir, "agent-readability.json"),
        `${JSON.stringify(manifest, null, 2)}\n`
      );
      this.info(`agent-readability.json: indexed ${docs.length} docs`);
    },
    name: "ngxdocs:agent-manifest",
  };
}

export function optimizeImagesPlugin(
  options: ImageOptimizationOptions
): Plugin {
  return {
    apply: "build",
    async closeBundle() {
      const files = await walkFiles(options.sourceDir, {
        extensions: ["png", "jpg", "jpeg", "webp", "avif"],
      });
      if (files.length === 0) {
        return;
      }
      const { default: sharp } = await import("sharp");
      const formats = options.formats ?? ["webp", "avif"];
      const sizes = [...new Set(options.sizes ?? [640, 1280])].sort(
        (a, b) => a - b
      );
      const quality = options.quality ?? 80;
      const outputDir = resolve(
        options.distDir,
        options.outputDir ?? "optimized"
      );
      const manifest: Record<
        string,
        { src: string; width: number; format: string }[]
      > = {};
      for (const file of files) {
        const source = normalizePath(relative(options.sourceDir, file));
        const stem = source.replace(/\.[^.]+$/, "");
        const variants: { src: string; width: number; format: string }[] = [];
        for (const width of sizes) {
          for (const format of formats) {
            const filename = `${stem}@${width}.${format}`;
            const output = resolve(outputDir, filename);
            await mkdir(dirname(output), { recursive: true });
            let pipeline = sharp(file).resize({
              width,
              withoutEnlargement: true,
            });
            pipeline = pipeline.toFormat(format, { quality });
            await pipeline.toFile(output);
            variants.push({
              format,
              src: `/${normalizePath(relative(options.distDir, output))}`,
              width,
            });
          }
        }
        manifest[source] = variants;
      }
      await writeFile(
        resolve(outputDir, "manifest.json"),
        `${JSON.stringify(manifest, null, 2)}\n`
      );
      this.info(
        `images: generated optimized variants for ${files.length} images`
      );
    },
    name: "ngxdocs:optimize-images",
  };
}

async function targetExists(distRoot: string, href: string): Promise<boolean> {
  const clean = href.split("#")[0].split("?")[0];
  const candidates = extname(clean)
    ? [clean]
    : [posix.join(clean, "index.html"), `${clean}.html`, clean];
  for (const candidate of candidates) {
    try {
      await readFile(resolve(distRoot, `.${candidate}`));
      return true;
    } catch {
      // Try the next static-host route shape.
    }
  }
  return false;
}

function stripFrontmatter(text: string): {
  body: string;
  title?: string;
  description?: string;
} {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n)+/.exec(text);
  const body = match ? text.slice(match[0].length) : text;
  let title: string | undefined;
  let description: string | undefined;
  for (const line of match?.[1].split(/\r?\n/) ?? []) {
    const value = /^(title|description):\s*(.+)$/.exec(line);
    if (value?.[1] === "title") {
      title = cleanScalar(value[2]);
    }
    if (value?.[1] === "description") {
      description = cleanScalar(value[2]);
    }
  }
  title ??= /^#\s+(.+)$/m.exec(body)?.[1].trim();
  return { body, description, title };
}

function cleanScalar(value: string): string {
  return value.trim().replaceAll(/^['"]|['"]$/g, "");
}

function normalizeDocumentationSlug(slug: string): string {
  return slug.replace(/(?:^|\/)index$/, "").replaceAll(/^\/+|\/+$/g, "");
}

function documentationPath(slug: string, docsRootSlug?: string): string {
  const normalized = normalizeDocumentationSlug(slug);
  if (!normalized || normalized === docsRootSlug) {
    return "/docs";
  }
  return `/docs/${normalized}`;
}
