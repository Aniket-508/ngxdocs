export interface ObsidianLinkTarget {
  slug: string;
  title?: string;
}

export interface ObsidianTransformOptions {
  resolveLink?: (target: string) => ObsidianLinkTarget | string | undefined;
  resolveAsset?: (target: string) => string | undefined;
}

export interface ObsidianTransformResult {
  markdown: string;
  links: readonly string[];
  embeds: readonly string[];
}

export function transformObsidianMarkdown(
  input: string,
  options: ObsidianTransformOptions = {}
): ObsidianTransformResult {
  const links: string[] = [];
  const embeds: string[] = [];
  let markdown = input.replaceAll(/%%[\s\S]*?%%/g, "");

  markdown = markdown.replaceAll(
    /!\[\[([^\]]+)\]\]/g,
    (_match, raw: string) => {
      const [target, label] = raw.split("|").map((part) => part.trim());
      embeds.push(target);
      const resolved = options.resolveAsset?.(target) ?? target;
      if (
        /\.md(?:#.*)?$/i.test(target) ||
        !/\.[a-z0-9]+(?:#.*)?$/i.test(target)
      ) {
        const link = resolveLink(target, options.resolveLink);
        return `[${label || link.label}](${link.href})`;
      }
      return `![${label || assetAlt(target)}](${resolved})`;
    }
  );

  markdown = markdown.replaceAll(
    /(?<!!)\[\[([^\]]+)\]\]/g,
    (_match, raw: string) => {
      const [target, label] = raw.split("|").map((part) => part.trim());
      links.push(target);
      const link = resolveLink(target, options.resolveLink);
      return `[${label || link.label}](${link.href})`;
    }
  );

  markdown = transformCallouts(markdown);
  markdown = markdown.replaceAll(
    /^(.*?)(?:\s+\^([a-zA-Z0-9-]+))\s*$/gm,
    (_match, line: string, id: string) => `<span id="${id}"></span>\n${line}`
  );

  return { embeds, links, markdown: markdown.trim() };
}

function resolveLink(
  raw: string,
  resolver: ObsidianTransformOptions["resolveLink"]
): { href: string; label: string } {
  const [path, fragment] = raw.replace(/\.md$/i, "").split("#");
  const resolved = resolver?.(path);
  const slug =
    typeof resolved === "string" ? resolved : (resolved?.slug ?? slugify(path));
  const label =
    typeof resolved === "object"
      ? (resolved.title ?? humanize(path))
      : humanize(path);
  return { href: `/${slug}${fragment ? `#${slugify(fragment)}` : ""}`, label };
}

function transformCallouts(value: string): string {
  const lines = value.split("\n");
  const output: string[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    const match = /^> \[!([a-zA-Z0-9_-]+)\][+-]?\s*(.*)$/.exec(lines[index]);
    if (!match) {
      output.push(lines[index]);
      continue;
    }
    output.push(
      `:::${match[1].toLowerCase()}${match[2] ? ` ${match[2]}` : ""}`
    );
    while (index + 1 < lines.length && lines[index + 1].startsWith(">")) {
      output.push(lines[++index].replace(/^> ?/, ""));
    }
    output.push(":::");
  }
  return output.join("\n");
}

function slugify(value: string): string {
  return value
    .replaceAll("\\", "/")
    .toLowerCase()
    .trim()
    .replaceAll(/[^\p{L}\p{N}/]+/gu, "-")
    .replaceAll(/^[-/]+|[-/]+$/g, "");
}

function humanize(value: string): string {
  const last = value.split(/[\\/]/).pop() ?? value;
  return last
    .replaceAll(/[-_]/g, " ")
    .replaceAll(/\b\w/g, (letter) => letter.toUpperCase());
}

function assetAlt(value: string): string {
  return decodeURIComponent(value.split(/[\\/]/).pop() ?? value).replace(
    /\.[^.]+$/,
    ""
  );
}
