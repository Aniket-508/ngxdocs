import { readFile, readdir } from "node:fs/promises";
import { relative, resolve } from "node:path";

export type AuditCategory =
  | "links"
  | "seo"
  | "accessibility"
  | "performance"
  | "security"
  | "content";
export type AuditImpact = "critical" | "serious" | "moderate" | "minor";

export interface AuditIssue {
  readonly file: string;
  readonly message: string;
  readonly category: AuditCategory;
  readonly impact: AuditImpact;
}

export interface AuditOptions {
  readonly root?: string;
  readonly contentDir?: string;
  readonly checkLinks?: boolean;
  readonly checkSeo?: boolean;
  readonly checkAccessibility?: boolean;
  readonly checkPerformance?: boolean;
  readonly checkSecurity?: boolean;
}

export interface AuditResult {
  readonly pages: number;
  readonly issues: readonly AuditIssue[];
  readonly summary: Record<AuditImpact, number>;
  readonly valid: boolean;
}

async function markdownFiles(directory: string): Promise<string[]> {
  const output: string[] = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = resolve(directory, entry.name);
    if (entry.isDirectory()) {
      output.push(...(await markdownFiles(file)));
    } else if (/\.mdx?$/i.test(entry.name)) {
      output.push(file);
    }
  }
  return output;
}

function splitFrontmatter(source: string): {
  attributes: Record<string, string>;
  body: string;
} {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source);
  if (!match) {
    return { attributes: {}, body: source };
  }
  const attributes: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const pair = /^([\w-]+):\s*(.+)$/.exec(line);
    if (pair) {
      attributes[pair[1]] = pair[2].trim().replace(/^['"]|['"]$/g, "");
    }
  }
  return { attributes, body: source.slice(match[0].length) };
}

function routeFor(contentRoot: string, file: string): string {
  return `/${relative(contentRoot, file)}`
    .replaceAll("\\", "/")
    .replace(/\/index\.mdx?$/i, "")
    .replace(/\.mdx?$/i, "");
}

function plainText(markdown: string): string {
  return markdown
    .replaceAll(/```[\s\S]*?```/g, " ")
    .replaceAll(/<[^>]+>/g, " ")
    .replaceAll(/!?(?:\[([^\]]*)\])\([^)]*\)/g, "$1")
    .replaceAll(/[#*_`>|~-]/g, " ")
    .replaceAll(/\s+/g, " ")
    .trim();
}

export async function auditDocs(
  options: AuditOptions = {}
): Promise<AuditResult> {
  const root = resolve(options.root ?? process.cwd());
  const contentRoot = resolve(root, options.contentDir ?? "src/content");
  const files = await markdownFiles(contentRoot);
  const routeSet = new Set(files.map((file) => routeFor(contentRoot, file)));
  const issues: AuditIssue[] = [];
  const add = (
    file: string,
    category: AuditCategory,
    impact: AuditImpact,
    message: string
  ) => issues.push({ category, file: relative(root, file), impact, message });

  for (const file of files) {
    const { attributes, body } = splitFrontmatter(await readFile(file, "utf8"));
    if (options.checkSeo !== false) {
      if (!attributes["title"]) {
        add(file, "seo", "critical", "Missing frontmatter title.");
      } else if (attributes["title"].length > 60) {
        add(
          file,
          "seo",
          "moderate",
          "Title exceeds the recommended 60 characters."
        );
      }
      if (!attributes["description"]) {
        add(file, "seo", "serious", "Missing frontmatter description.");
      } else if (attributes["description"].length > 160) {
        add(
          file,
          "seo",
          "moderate",
          "Description exceeds the recommended 160 characters."
        );
      }
    }

    if (options.checkAccessibility !== false) {
      let previous = 0;
      for (const heading of body.matchAll(/^(#{1,6})\s+.+$/gm)) {
        const level = heading[1].length;
        if (previous > 0 && level > previous + 1) {
          add(
            file,
            "accessibility",
            "serious",
            `Heading level skips from h${previous} to h${level}.`
          );
        }
        previous = level;
      }
      for (const image of body.matchAll(/!\[([^\]]*)\]\([^)]+\)/g)) {
        if (!image[1].trim()) {
          add(file, "accessibility", "serious", "Image is missing alt text.");
        }
      }
    }

    if (options.checkLinks !== false) {
      for (const link of body.matchAll(
        /(?<!!)\[[^\]]*\]\(([^)\s#?]+)[^)]*\)/g
      )) {
        const href = link[1];
        if (!href.startsWith("/") || href.startsWith("//")) {
          continue;
        }
        const normalized = href.replace(/^\/docs/, "") || "/";
        if (!routeSet.has(normalized)) {
          add(file, "links", "critical", `Broken documentation link: ${href}`);
        }
      }
    }

    if (options.checkSecurity !== false) {
      for (const match of body.matchAll(/\bhttp:\/\/[^\s)]+/g)) {
        add(file, "security", "moderate", `Insecure HTTP URL: ${match[0]}`);
      }
      if (/<script\b/i.test(body)) {
        add(
          file,
          "security",
          "serious",
          "Inline script content requires an explicit security review."
        );
      }
    }

    const text = plainText(body);
    const words = text ? text.split(/\s+/).length : 0;
    if (words < 40) {
      add(
        file,
        "content",
        "minor",
        "Page has very little explanatory content."
      );
    }
    if (options.checkPerformance !== false && body.length > 120_000) {
      add(
        file,
        "performance",
        "moderate",
        "Page source exceeds 120 KB; consider splitting it."
      );
    }
  }

  const summary: Record<AuditImpact, number> = {
    critical: 0,
    minor: 0,
    moderate: 0,
    serious: 0,
  };
  for (const issue of issues) {
    summary[issue.impact]++;
  }
  return {
    issues,
    pages: files.length,
    summary,
    valid: summary.critical === 0,
  };
}

export function formatAuditResult(result: AuditResult): string {
  const lines = [
    `Audited ${result.pages} documentation pages.`,
    `Critical ${result.summary.critical} · Serious ${result.summary.serious} · Moderate ${result.summary.moderate} · Minor ${result.summary.minor}`,
  ];
  for (const issue of result.issues) {
    lines.push(
      `${issue.impact.toUpperCase()} [${issue.category}] ${issue.file}: ${issue.message}`
    );
  }
  return lines.join("\n");
}
