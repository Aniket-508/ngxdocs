import type { SidebarCategory, SidebarDoc, SidebarNode } from "ngxdocs-core";

interface DocsMeta {
  root?: boolean;
  title?: string;
  description?: string;
  icon?: string;
  order?: number;
  defaultOpen?: boolean;
  pages?: MetaEntry[];
}

interface MetaPage {
  page: string;
  title?: string;
  description?: string;
  icon?: string;
  slug?: string;
}

interface MetaFolder {
  folder: string;
  title?: string;
  description?: string;
  icon?: string;
  defaultOpen?: boolean;
}

type MetaEntry = string | MetaPage | MetaFolder;

const META_FILES = import.meta.glob<string>("/src/content/**/meta.json", {
  eager: true,
  import: "default",
  query: "?raw",
});

const METADATA = new Map<string, DocsMeta>(
  Object.entries(META_FILES).map(([filename, source]) => [
    directoryFor(filename),
    JSON.parse(source) as DocsMeta,
  ])
);

/** Build the docs tree from the content metadata files. */
export function getSidebar(): SidebarNode[] {
  return [...METADATA.entries()]
    .filter(([, meta]) => meta.root)
    .sort(([, left], [, right]) => (left.order ?? 0) - (right.order ?? 0))
    .map(([directory, meta]): SidebarCategory => ({
      defaultOpen: true,
      description: meta.description,
      icon: meta.icon,
      items: buildEntries(directory, meta.pages ?? []),
      kind: "category",
      label: meta.title ?? humanize(directory || "docs"),
    }));
}

function buildEntries(
  directory: string,
  entries: readonly MetaEntry[]
): SidebarNode[] {
  const nodes: SidebarNode[] = [];
  for (const entry of entries) {
    const node = toNode(directory, entry);
    if (Array.isArray(node)) {
      nodes.push(...node);
    } else if (node) {
      nodes.push(node);
    }
  }
  return nodes;
}

function toNode(
  directory: string,
  entry: MetaEntry
): SidebarNode | SidebarNode[] | null {
  if (typeof entry === "string") {
    const separator = /^---(.+)---$/.exec(entry);
    if (separator) {
      return { kind: "separator", label: separator[1].trim() };
    }
    if (entry.startsWith("!")) {
      return null;
    }
    if (entry === "...") {
      return [];
    }
    if (entry.startsWith("...")) {
      const folder = normalizePath(directory, entry.slice(3));
      return buildFolder(folder)?.items ?? [];
    }
    const path = normalizePath(directory, entry);
    return METADATA.has(path) ? buildFolder(path) : buildPage(path);
  }

  if ("folder" in entry) {
    const folder = buildFolder(normalizePath(directory, entry.folder));
    if (!folder) {
      return null;
    }
    return {
      ...folder,
      defaultOpen: entry.defaultOpen ?? folder.defaultOpen,
      description: entry.description ?? folder.description,
      icon: entry.icon ?? folder.icon,
      label: entry.title ?? folder.label,
    };
  }

  const path = normalizePath(directory, entry.page);
  return buildPage(path, entry);
}

function buildFolder(directory: string): SidebarCategory | null {
  const meta = METADATA.get(directory);
  if (!meta) {
    return null;
  }
  return {
    defaultOpen: meta.defaultOpen,
    description: meta.description,
    icon: meta.icon,
    items: buildEntries(directory, meta.pages ?? []),
    kind: "category",
    label: meta.title ?? humanize(lastSegment(directory)),
  };
}

function buildPage(path: string, entry?: MetaPage): SidebarDoc {
  const id = entry?.slug ?? path.replace(/(?:^|\/)index$/, "");
  return {
    description: entry?.description,
    icon: entry?.icon,
    id,
    kind: "doc",
    label: entry?.title ?? humanize(lastSegment(id || path)),
  };
}

function directoryFor(filename: string): string {
  return filename
    .replace(/^.*\/content\/?/, "")
    .replace(/(?:^|\/)meta\.json$/, "");
}

function normalizePath(directory: string, path: string): string {
  const parts = `${directory}/${path}`.split("/");
  const normalized: string[] = [];
  for (const part of parts) {
    if (!part || part === ".") {
      continue;
    }
    if (part === "..") {
      normalized.pop();
    } else {
      normalized.push(part);
    }
  }
  return normalized.join("/");
}

function lastSegment(path: string): string {
  return path.split("/").at(-1) ?? path;
}

function humanize(value: string): string {
  return value
    .split("-")
    .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
    .join(" ");
}
