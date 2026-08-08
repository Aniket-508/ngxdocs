import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Plugin } from 'vite';

export interface CopyMarkdownEntry {
  src: string;
  dst: string;
  frontmatterTitle?: string;
}

export interface CopyMarkdownOptions {
  entries: ReadonlyArray<CopyMarkdownEntry>;
}

export function copyMarkdownPlugin(options: CopyMarkdownOptions): Plugin {
  const sync = () => {
    for (const entry of options.entries) {
      const body = readFileSync(entry.src, 'utf8');
      const out = entry.frontmatterTitle
        ? `---\ntitle: ${entry.frontmatterTitle}\n---\n\n${body}`
        : body;
      mkdirSync(dirname(entry.dst), { recursive: true });
      writeFileSync(entry.dst, out, 'utf8');
    }
  };
  return {
    name: '@docs:copy-markdown',
    buildStart() {
      sync();
    },
    configureServer() {
      sync();
    },
  };
}
