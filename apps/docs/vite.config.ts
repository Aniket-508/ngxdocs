/// <reference types="vitest" />

import { resolve } from "node:path";

import analog from "@analogjs/platform";
import { story as storyPlugin } from "@ngxdocs/story/vite";
import { getConfig, ngxdocs } from "@ngxdocs/vite";
import tailwindcss from "@tailwindcss/vite";
import mdxPlugin from "ngxdocs-mdx/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

import { getDefaultConfig } from "../../packages/cli/config/src/index.js";
import { createSource } from "../../packages/core/src/lib/source.js";
import { ai } from "../../packages/create-app/plugins/ai/src/index.js";
import { analogUseSrc } from "../../packages/create-app/plugins/analog-use-src/src/index.js";
import { analogUseTakumi } from "../../packages/create-app/plugins/analog-use-takumi/src/index.js";
import { biome } from "../../packages/create-app/plugins/biome/src/index.js";
import { eslint } from "../../packages/create-app/plugins/eslint/src/index.js";
import { oramaCloud } from "../../packages/create-app/plugins/orama-cloud/src/index.js";
import { oxlint } from "../../packages/create-app/plugins/oxlint/src/index.js";
import { remarkTypeScriptToJavaScript } from "../../packages/docgen/src/index.js";
import { exportEpub } from "../../packages/epub/src/index.js";
import { createLocalSource } from "../../packages/local-content/src/index.js";
import {
  localContentPlugin,
  watchWithVite,
} from "../../packages/local-md/dev/vite/src/index.js";
import { createMarkdownPreset } from "../../packages/mdx/src/preset.js";
import { createGenerator } from "../../packages/typescript/src/index.js";

const REPO_ROOT = resolve(import.meta.dirname, "../..");
const CLI_INSTALLER_MODULE = await import(
  resolve(
    REPO_ROOT,
    "dist/packages/cli/fesm2022/ngxdocs-cli-registry-installer.mjs"
  )
);
const CONTENT_DIR = resolve(import.meta.dirname, "src/content");
const CLIENT_DIST = resolve(REPO_ROOT, "dist/apps/docs/client");
const SITE_URL = "https://ngxdocs.dev";
const NON_DEFAULT_LOCALES = [] as const;
const contentRouteTail = (file: {
  name: string;
  relativePath?: string;
}): string =>
  file.name === "index"
    ? (file.relativePath ?? "").split("/").filter(Boolean).join("/")
    : [...(file.relativePath ?? "").split("/").filter(Boolean), file.name].join(
        "/"
      );
const DOCGEN_TS2JS_TREE = {
  children: [
    {
      lang: "ts",
      meta: "ts2js",
      type: "code",
      value: "const framework: string = 'Angular';",
    },
  ],
  type: "root",
} as const;
remarkTypeScriptToJavaScript()(DOCGEN_TS2JS_TREE as never, {} as never);
const DOCGEN_TS2JS_SAMPLE = (
  DOCGEN_TS2JS_TREE.children[0] as unknown as {
    children: { children: { value: string }[] }[];
  }
).children[1].children[0].value;
const EPUB_SAMPLE = await exportEpub({
  author: "Ngxdocs",
  source: createSource([
    {
      attributes: { title: "Introduction" },
      content:
        "## Angular-native documentation\n\nGenerated from an Ngxdocs source.",
      filename: "samples/epub-introduction.md",
    },
  ]),
  title: "Ngxdocs build sample",
});
const TYPESCRIPT_SAMPLE = await createGenerator().generateTypeTable({
  type: "{ title: string; basePath?: string }",
});
const CREATE_APP_PLUGIN_NAMES = [
  ai("openrouter"),
  biome(),
  eslint(),
  analogUseSrc(),
  analogUseTakumi(),
  oramaCloud(),
  oxlint(),
].map((plugin) => plugin.name ?? "anonymous");
const CLI_DEFAULT_CONFIG = await getDefaultConfig(import.meta.dirname);
const CLI_INSTALLER_NAME = CLI_INSTALLER_MODULE.NgxdocsComponentInstaller.name;
const LOCAL_DOCS_SOURCE = createLocalSource({
  dir: CONTENT_DIR,
  integration: {
    include: ["**/*.md"],
    async parse(file) {
      return {
        data: { path: file.path, source: await file.read() },
        type: "page",
      };
    },
  },
});
watchWithVite(LOCAL_DOCS_SOURCE);

export default defineConfig(async ({ mode }) => {
  const frameworkConfig = await getConfig({ root: import.meta.dirname });
  return {
    ...frameworkConfig,
    build: {
      emptyOutDir: true,
      outDir: "../../dist/apps/docs/client",
      reportCompressedSize: true,
      target: ["es2020"],
    },
    cacheDir: resolve(REPO_ROOT, "node_modules/.vite/docs"),
    define: {
      "import.meta.env.NGX_DOCS_CLI_COMPONENTS_DIR": JSON.stringify(
        CLI_DEFAULT_CONFIG.aliases.componentsDir
      ),
      "import.meta.env.NGX_DOCS_CLI_FRAMEWORK": JSON.stringify(
        CLI_DEFAULT_CONFIG.framework
      ),
      "import.meta.env.NGX_DOCS_CLI_INSTALLER":
        JSON.stringify(CLI_INSTALLER_NAME),
      "import.meta.env.NGX_DOCS_CREATE_APP_PLUGINS": JSON.stringify(
        CREATE_APP_PLUGIN_NAMES.join(", ")
      ),
      "import.meta.env.NGX_DOCS_EPUB_BYTES": JSON.stringify(
        EPUB_SAMPLE.byteLength
      ),
      "import.meta.env.NGX_DOCS_EPUB_MAGIC": JSON.stringify(
        EPUB_SAMPLE.subarray(0, 2).toString()
      ),
      "import.meta.env.NGX_DOCS_TS2JS_SAMPLE":
        JSON.stringify(DOCGEN_TS2JS_SAMPLE),
      "import.meta.env.NGX_DOCS_TYPESCRIPT_ENTRIES": JSON.stringify(
        TYPESCRIPT_SAMPLE[0]?.entries.length ?? 0
      ),
      "import.meta.env.NGX_DOCS_TYPESCRIPT_NAME": JSON.stringify(
        TYPESCRIPT_SAMPLE[0]?.name
      ),
      "import.meta.vitest": mode !== "production",
    },
    plugins: [
      ...mdxPlugin(),
      storyPlugin(),
      localContentPlugin(),
      analog({
        content: {
          highlighter: "shiki",
          markedOptions: {
            extensions: createMarkdownPreset(),
          },
          shikiOptions: {
            highlight: {
              themes: { dark: "night-owl", light: "github-light" },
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
              skipLangs: [
                "treeview",
                "mermaid",
                "diff-ts",
                "diff-typescript",
              ] as never,
            },
          },
        },
        prerender: {
          discover: true,
          routes: [
            "/",
            "/docs",
            "/api/og/home.webp",
            "/api/og/satori/home.png",
            {
              contentDir: "/src/content",
              outputSourceFile: (file) => file.content,
              recursive: true,
              transform: (file) => {
                if (file.name === "quick-start") {
                  return false;
                }
                const tail = contentRouteTail(file);
                if (!tail) {
                  return false;
                }
                return `/docs/${tail}`;
              },
            },
            {
              contentDir: "/src/content",
              outputSourceFile: (file) => file.content,
              recursive: true,
              transform: (file) => {
                const tail = contentRouteTail(file);
                return tail ? `/api/og/docs/${tail}.webp` : false;
              },
            },
            {
              contentDir: "/src/content",
              outputSourceFile: (file) => file.content,
              recursive: true,
              transform: (file) => {
                const tail = contentRouteTail(file);
                return tail ? `/api/og/satori/docs/${tail}.png` : false;
              },
            },
          ],
        },
        static: true,
      }),
      ...ngxdocs({
        agentManifest: {
          docsRootSlug: "quick-start",
          siteDescription:
            "Angular-native, AI-readable documentation powered by Analog.",
        },
        contentDir: CONTENT_DIR,
        distDir: CLIENT_DIST,
        headers: {},
        images: {
          formats: ["webp", "avif"],
          sizes: [320, 640, 1280],
          sourceDir: resolve(import.meta.dirname, "public/img"),
        },
        llmsTxt: { docsRootSlug: "quick-start" },
        locales: NON_DEFAULT_LOCALES,
        packageJsonPath: resolve(import.meta.dirname, "package.json"),
        redirects: {
          entries: [
            { from: "/documentation/*", status: 301, to: "/docs/:splat" },
          ],
        },
        rss: {
          docsRootSlug: "quick-start",
          siteDescription:
            "New and updated guides from the Ngxdocs documentation.",
        },
        siteName: "Ngxdocs",
        siteUrl: SITE_URL,
        sitemap: { docsRootSlug: "quick-start" },
        skipLlmsLocales: NON_DEFAULT_LOCALES,
      }),
      tailwindcss(),
      // Analog's nested Nitro SSR build does not inherit Vite's native
      // Tsconfig path resolution, so keep the explicit bridge on Vite 8.
      tsconfigPaths({
        projects: [
          resolve(REPO_ROOT, "tsconfig.base.json"),
          resolve(import.meta.dirname, "tsconfig.app.json"),
        ],
      }),
    ],
    resolve: {
      ...frameworkConfig.resolve,
      // The workspace @ngxdocs/content package and the app must share the
      // Same Analog content injection tokens during SSR/prerendering.
      dedupe: [
        ...new Set([
          ...(frameworkConfig.resolve?.dedupe ?? []),
          "@analogjs/content",
          "@angular/common",
          "@angular/core",
          "@angular/router",
        ]),
      ],
    },
    root: import.meta.dirname,
    server: {
      ...frameworkConfig.server,
      fs: {
        ...frameworkConfig.server?.fs,
        // Fontsource resolves through pnpm's workspace store. Analog serves
        // This app from apps/docs, so explicitly allow the repository root or
        // Vite rejects the WOFF2 requests during development.
        allow: [
          ...new Set([...(frameworkConfig.server?.fs?.allow ?? []), REPO_ROOT]),
        ],
      },
    },
    test: {
      coverage: {
        provider: "v8",
        reportsDirectory: "../../coverage/apps/docs",
      },
      environment: "jsdom",
      globals: true,
      include: ["**/*.spec.ts"],
      passWithNoTests: true,
      reporters: ["default"],
      setupFiles: ["src/test-setup.ts"],
    },
  };
});
