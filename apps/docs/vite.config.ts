/// <reference types="vitest" />

import { resolve } from "node:path";
import analog from "@analogjs/platform";
import tailwindcss from "@tailwindcss/vite";
import { getConfig, ngxdocs } from "@ngxdocs/vite";
import { story as storyPlugin } from "@ngxdocs/story/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { createSource } from "../../packages/core/src/lib/source.js";
import { ai } from "../../packages/create-app/plugins/ai/src/index.js";
import { biome } from "../../packages/create-app/plugins/biome/src/index.js";
import { eslint } from "../../packages/create-app/plugins/eslint/src/index.js";
import { nextUseSrc } from "../../packages/create-app/plugins/next-use-src/src/index.js";
import { nextUseTakumi } from "../../packages/create-app/plugins/next-use-takumi/src/index.js";
import { oramaCloud } from "../../packages/create-app/plugins/orama-cloud/src/index.js";
import { oxlint } from "../../packages/create-app/plugins/oxlint/src/index.js";
import { getDefaultConfig } from "../../packages/cli/config/src/index.js";
import { createMarkdownPreset } from "../../packages/mdx/src/preset.js";
import mdxPlugin from "ngxdocs-mdx/vite";
import { remarkTypeScriptToJavaScript } from "../../packages/docgen/src/index.js";
import { exportEpub } from "../../packages/epub/src/index.js";
import { createGenerator } from "../../packages/typescript/src/index.js";
import { createLocalSource } from "../../packages/local-content/src/index.js";
import { localContentPlugin, watchWithVite } from "../../packages/local-md/dev/vite/src/index.js";

const REPO_ROOT = resolve(import.meta.dirname, "../..");
const CLI_INSTALLER_MODULE = await import(
  resolve(REPO_ROOT, "dist/packages/cli/fesm2022/ngxdocs-cli-registry-installer.mjs")
);
const CONTENT_DIR = resolve(import.meta.dirname, "src/content");
const CLIENT_DIST = resolve(REPO_ROOT, "dist/apps/docs/client");
const SITE_URL = "https://ngxdocs.dev";
const NON_DEFAULT_LOCALES = [] as const;
const DOCGEN_TS2JS_TREE = {
  type: "root",
  children: [
    {
      type: "code",
      lang: "ts",
      meta: "ts2js",
      value: "const framework: string = 'Angular';",
    },
  ],
} as const;
remarkTypeScriptToJavaScript()(DOCGEN_TS2JS_TREE as never, {} as never);
const DOCGEN_TS2JS_SAMPLE = (
  DOCGEN_TS2JS_TREE.children[0] as unknown as {
    children: Array<{ children: Array<{ value: string }> }>;
  }
).children[1].children[0].value;
const EPUB_SAMPLE = await exportEpub({
  source: createSource([
    {
      filename: "samples/epub-introduction.md",
      content: "## Angular-native documentation\n\nGenerated from an ngxdocs source.",
      attributes: { title: "Introduction" },
    },
  ]),
  title: "ngxdocs build sample",
  author: "ngxdocs",
});
const TYPESCRIPT_SAMPLE = await createGenerator().generateTypeTable({
  type: "{ title: string; basePath?: string }",
});
const CREATE_APP_PLUGIN_NAMES = [
  ai("openrouter"),
  biome(),
  eslint(),
  nextUseSrc(),
  nextUseTakumi(),
  oramaCloud(),
  oxlint(),
].map((plugin) => plugin.name ?? "anonymous");
const CLI_DEFAULT_CONFIG = await getDefaultConfig(import.meta.dirname);
const CLI_INSTALLER_NAME = CLI_INSTALLER_MODULE.FumadocsComponentInstaller.name;
const LOCAL_DOCS_SOURCE = createLocalSource({
  dir: CONTENT_DIR,
  integration: {
    include: ["**/*.md"],
    async parse(file) {
      return { type: "page", data: { path: file.path, source: await file.read() } };
    },
  },
});
watchWithVite(LOCAL_DOCS_SOURCE);

export default defineConfig(async ({ mode }) => {
  const frameworkConfig = await getConfig({ root: import.meta.dirname });
  return {
    ...frameworkConfig,
    root: import.meta.dirname,
    cacheDir: resolve(REPO_ROOT, "node_modules/.vite/docs"),
    build: {
      outDir: "../../dist/apps/docs/client",
      emptyOutDir: true,
      reportCompressedSize: true,
      target: ["es2020"],
    },
    plugins: [
      ...mdxPlugin(),
      storyPlugin(),
      localContentPlugin(),
      analog({
        static: true,
        prerender: {
          discover: true,
          routes: [
            "/",
            "/docs",
            {
              contentDir: "/src/content",
              recursive: true,
              transform: (file) => {
                const tail =
                  file.name === "index"
                    ? (file.relativePath ?? "").split("/").filter(Boolean).join("/")
                    : [...(file.relativePath ?? "").split("/").filter(Boolean), file.name].join(
                        "/",
                      );
                if (!tail) return false;
                return `/docs/${tail}`;
              },
              outputSourceFile: (file) => file.content,
            },
          ],
        },
        content: {
          highlighter: "shiki",
          shikiOptions: {
            highlight: {
              themes: { light: "github-light", dark: "night-owl" },
            },
            highlighter: {
              additionalLangs: [
                "bash",
                "json",
                "jsonc",
                "toml",
                "yaml",
                "diff",
                "scss",
                "xml",
                "markdown",
              ],
              skipLangs: ["treeview", "mermaid", "diff-ts", "diff-typescript"] as never,
            },
          },
          markedOptions: {
            extensions: createMarkdownPreset(),
          },
        },
      }),
      ...ngxdocs({
        siteUrl: SITE_URL,
        siteName: "ngxdocs",
        contentDir: CONTENT_DIR,
        distDir: CLIENT_DIST,
        packageJsonPath: resolve(import.meta.dirname, "package.json"),
        locales: NON_DEFAULT_LOCALES,
        skipLlmsLocales: NON_DEFAULT_LOCALES,
      }),
      tailwindcss(),
      // Analog's nested Nitro SSR build does not inherit Vite's native
      // tsconfig path resolution, so keep the explicit bridge on Vite 8.
      tsconfigPaths({
        projects: [
          resolve(REPO_ROOT, "tsconfig.base.json"),
          resolve(import.meta.dirname, "tsconfig.app.json"),
        ],
      }),
    ],
    test: {
      reporters: ["default"],
      coverage: {
        reportsDirectory: "../../coverage/apps/docs",
        provider: "v8",
      },
      globals: true,
      environment: "jsdom",
      passWithNoTests: true,
      setupFiles: ["src/test-setup.ts"],
      include: ["**/*.spec.ts"],
    },
    define: {
      "import.meta.vitest": mode !== "production",
      "import.meta.env.NGX_DOCS_TS2JS_SAMPLE": JSON.stringify(DOCGEN_TS2JS_SAMPLE),
      "import.meta.env.NGX_DOCS_EPUB_BYTES": JSON.stringify(EPUB_SAMPLE.byteLength),
      "import.meta.env.NGX_DOCS_EPUB_MAGIC": JSON.stringify(EPUB_SAMPLE.subarray(0, 2).toString()),
      "import.meta.env.NGX_DOCS_TYPESCRIPT_NAME": JSON.stringify(TYPESCRIPT_SAMPLE[0]?.name),
      "import.meta.env.NGX_DOCS_TYPESCRIPT_ENTRIES": JSON.stringify(
        TYPESCRIPT_SAMPLE[0]?.entries.length ?? 0,
      ),
      "import.meta.env.NGX_DOCS_CREATE_APP_PLUGINS": JSON.stringify(
        CREATE_APP_PLUGIN_NAMES.join(", "),
      ),
      "import.meta.env.NGX_DOCS_CLI_FRAMEWORK": JSON.stringify(CLI_DEFAULT_CONFIG.framework),
      "import.meta.env.NGX_DOCS_CLI_COMPONENTS_DIR": JSON.stringify(
        CLI_DEFAULT_CONFIG.aliases.componentsDir,
      ),
      "import.meta.env.NGX_DOCS_CLI_INSTALLER": JSON.stringify(CLI_INSTALLER_NAME),
    },
  };
});
