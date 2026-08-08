/// <reference types="vitest" />

import { resolve } from 'node:path';
import analog from '@analogjs/platform';
import tailwindcss from '@tailwindcss/vite';
import { nxViteTsPaths } from '@nx/vite/plugins/nx-tsconfig-paths.plugin';
import { defineConfig } from 'vite';
import {
  admonitionExtension,
  brokenLinksPlugin,
  copyMarkdownPlugin,
  llmsTxtPlugin,
  mdxTabsExtension,
  sitemapPlugin,
} from './vite/index.js';

const REPO_ROOT = resolve(import.meta.dirname, '../..');
const CONTENT_DIR = resolve(import.meta.dirname, 'src/content');
const CLIENT_DIST = resolve(REPO_ROOT, 'dist/apps/docs/client');
const SITE_URL = 'https://your-site.com';
const NON_DEFAULT_LOCALES = [] as const;

export default defineConfig(({ mode }) => ({
  root: import.meta.dirname,
  build: {
    outDir: '../../dist/apps/docs/client',
    reportCompressedSize: true,
    target: ['es2020'],
  },
  plugins: [
    analog({
      static: true,
      prerender: {
        discover: true,
        routes: [
          '/',
          {
            contentDir: '/src/content',
            recursive: true,
            transform: (file) => {
              const tail =
                file.name === 'index'
                  ? (file.relativePath ?? '').split('/').filter(Boolean).join('/')
                  : [...(file.relativePath ?? '').split('/').filter(Boolean), file.name].join('/');
              if (!tail) return false;
              return `/docs/${tail}`;
            },
            outputSourceFile: (file) => file.content,
          },
        ],
      },
      content: {
        highlighter: 'shiki',
        shikiOptions: {
          highlight: {
            themes: { light: 'github-light', dark: 'night-owl' },
          },
          highlighter: {
            additionalLangs: [
              'bash',
              'json',
              'jsonc',
              'toml',
              'yaml',
              'diff',
              'scss',
              'xml',
              'markdown',
            ],
            skipLangs: [
              'treeview',
              'mermaid',
              'diff-ts',
              'diff-typescript',
            ] as never,
          },
        },
        markedOptions: {
          extensions: [admonitionExtension, mdxTabsExtension],
        },
      },
    }),
    sitemapPlugin({
      siteUrl: SITE_URL,
      contentDir: CONTENT_DIR,
      distDir: CLIENT_DIST,
      locales: NON_DEFAULT_LOCALES,
    }),
    llmsTxtPlugin({
      siteUrl: SITE_URL,
      siteName: 'Your Docs',
      contentDir: CONTENT_DIR,
      distDir: CLIENT_DIST,
      skipLocales: NON_DEFAULT_LOCALES,
    }),
    brokenLinksPlugin({ distDir: CLIENT_DIST }),
    tailwindcss(),
    nxViteTsPaths(),
  ],
  test: {
    reporters: ['default'],
    coverage: {
      reportsDirectory: '../../coverage/apps/docs',
      provider: 'v8',
    },
    globals: true,
    environment: 'jsdom',
    setupFiles: ['src/test-setup.ts'],
    include: ['**/*.spec.ts'],
    cache: {
      dir: '../../node_modules/.vitest',
    },
  },
  define: {
    'import.meta.vitest': mode !== 'production',
  },
}));
