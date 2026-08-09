import { createSource } from "./source";
import type {
  DocsContentFile,
  DocsFrontmatter,
  DocsPage,
  DocsSource,
} from "./source";

export interface LoaderPlugin {
  name: string;
  transform?(files: readonly DocsContentFile[]): readonly DocsContentFile[];
}

export interface LoaderConfig {
  baseUrl?: string;
  plugins?: readonly LoaderPlugin[];
}

export function loader(
  files: readonly DocsContentFile<DocsFrontmatter>[],
  config: LoaderConfig = {}
): DocsSource {
  const transformed = (config.plugins ?? []).reduce<readonly DocsContentFile[]>(
    (current, plugin) => plugin.transform?.(current) ?? current,
    files
  );
  return createSource(
    transformed as readonly DocsContentFile<DocsFrontmatter>[],
    {
      basePath: config.baseUrl,
    }
  );
}

export function dynamicLoader(
  load: () =>
    | readonly DocsContentFile<DocsFrontmatter>[]
    | Promise<readonly DocsContentFile<DocsFrontmatter>[]>,
  config: LoaderConfig = {}
) {
  return async (): Promise<DocsSource> => loader(await load(), config);
}

export function getSlugs(file: string): string[] {
  return file
    .replaceAll("\\", "/")
    .replace(/\.(?:md|mdx)$/, "")
    .split("/")
    .filter(Boolean)
    .filter((part) => part !== "index");
}

export function slugsFromData(key = "slug") {
  return (file: DocsContentFile): string[] => {
    const value = file.attributes[key];
    return typeof value === "string"
      ? value.split("/").filter(Boolean)
      : getSlugs(file.slug ?? file.filename);
  };
}

export function slugsPlugin(resolve = slugsFromData()): LoaderPlugin {
  return {
    name: "slugs",
    transform: (files) =>
      files.map((file) => ({ ...file, slug: resolve(file).join("/") })),
  };
}

export function statusBadgesPlugin(
  resolve: (page: DocsContentFile) => string | undefined = (page) =>
    page.attributes.badge as string | undefined
): LoaderPlugin {
  return {
    name: "status-badges",
    transform: (files) =>
      files.map((file) => ({
        ...file,
        attributes: { ...file.attributes, badge: resolve(file) },
      })),
  };
}

export function lucideIconsPlugin(
  resolve: (name: string) => unknown = (name) => name
): LoaderPlugin {
  return {
    name: "lucide-icons",
    transform: (files) =>
      files.map((file) => ({
        ...file,
        attributes: {
          ...file.attributes,
          resolvedIcon:
            typeof file.attributes.icon === "string"
              ? resolve(file.attributes.icon)
              : undefined,
        },
      })),
  };
}

export interface SourceSchema<T = DocsFrontmatter> {
  parse(value: unknown): T;
}

export function defineSourceSchema<T>(
  parse: SourceSchema<T>["parse"]
): SourceSchema<T> {
  return { parse };
}

export function pageToLLMText(page: DocsPage): string {
  return [`# ${page.title}`, page.description, page.body]
    .filter(Boolean)
    .join("\n\n");
}

export function sourceToLLMText(source: DocsSource): string {
  return source.pages.map(pageToLLMText).join("\n\n---\n\n");
}
