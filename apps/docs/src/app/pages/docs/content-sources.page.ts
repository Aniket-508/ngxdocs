import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import {
  createTransformerPipeline,
  docsCollection,
  generateCollectionTypes,
} from "@ngxdocs/content";
import { docsStore } from "@ngxdocs/content/runtime";
import { createContentCollectionSource, createMDXSource } from "@ngxdocs/content-collections";
import { transformMDX } from "@ngxdocs/content-collections/configuration";
import { compileExecutableMdx, compileMarkdown } from "@ngxdocs/local-md";
import { rendererFromSerialized } from "@ngxdocs/local-md/client";
import { DevClient } from "@ngxdocs/local-md/dev/react-client";
import { compileMDX, compileRemoteMdxRuntime } from "@ngxdocs/mdx-remote";
import { RemoteMdx } from "@ngxdocs/mdx-remote/client";
import type { GeneratedDoc, Generator } from "ngxdocs-typescript";
import { AutoTypeTable, TypeTable } from "ngxdocs-typescript/ui";
import { DocSeo } from "../../seo";

const localDocument = compileMarkdown(`---
title: Local Markdown
---
## Cached source

Local files are scanned, validated, cached, and invalidated by the Vite watcher.
`);

const remoteDocument = compileMDX({
  filePath: "https://content.example/remote.mdx",
  source: `---
title: Remote MDX
---
## ETag-aware compilation

Remote content uses the same Markdown preset and preserves frontmatter and table-of-contents data.
`,
});

const collectionSource = createContentCollectionSource([
  {
    _meta: { filePath: "adapters/content-collections.md" },
    content: "Generated collection document",
    frontmatter: {
      title: "Content Collections adapter",
      description: "Normalized into the ngxdocs source contract.",
      section: "Adapters",
    },
  },
]);

const virtualCollectionSource = createMDXSource(
  [{ _meta: { filePath: "adapters/content-collections.mdx" }, title: "Adapter" }],
  [{ _meta: { filePath: "adapters/meta.json" }, pages: ["content-collections"] }],
);

const groupedCollection = docsCollection({
  dir: "src/content",
  docs: { basePath: "/docs" },
  meta: { format: "json" },
});

const runtimeSource = docsStore(
  {
    list: () => [
      {
        path: "runtime.mdx",
        fullPath: "/src/content/runtime.mdx",
        frontmatter: { title: "Runtime source" },
      },
    ],
  },
  {
    list: () => [
      {
        path: "meta.json",
        fullPath: "/src/content/meta.json",
        data: { title: "Runtime section" },
      },
    ],
  },
).toNgxdocsSource();

const typeDocs: GeneratedDoc = {
  id: "docs-config",
  name: "DocsConfig",
  kind: "interface",
  description: "Configuration extracted by the TypeScript checker and rendered by Angular.",
  type: "DocsConfig",
  entries: [
    {
      name: "title",
      description: "Site title.",
      type: "string",
      simplifiedType: "string",
      tags: [],
      required: true,
      deprecated: false,
      readonly: true,
    },
    {
      name: "basePath",
      description: "Optional documentation base path.",
      type: "string | undefined",
      simplifiedType: "union",
      defaultValue: '"/docs"',
      tags: [{ name: "defaultValue", text: '"/docs"' }],
      required: false,
      deprecated: false,
      readonly: false,
    },
  ],
};

@Component({
  imports: [AutoTypeTable, DevClient, RemoteMdx, TypeTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: grid;
      gap: 2rem;
    }
    .grid {
      display: grid;
      gap: 1rem;
      grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
    }
    .card {
      border: 1px solid var(--ngxdocs-border, #d4d4d8);
      border-radius: 0.75rem;
      padding: 1rem;
    }
    code {
      font-size: 0.85rem;
    }
  `,
  template: `
    <section data-content-sources>
      <ngxdocs-local-content-dev-client />
      <h1>Content source packages</h1>
      <p>
        The Vite build itself is backed by <code>@ngxdocs/local-content</code> and
        <code>@ngxdocs/local-md</code>. This page exercises their compiler output, the remote cache
        format, the Content Collections adapter, the standalone WebSocket refresh client, and the
        Angular type table.
      </p>
    </section>

    <div class="grid">
      <article class="card" data-local-markdown>
        <h2>{{ localDocument.frontmatter.title }}</h2>
        <p>{{ localDocument.toc.length }} table-of-contents entry</p>
        <div [innerHTML]="localDocument.html"></div>
      </article>

      <article class="card" data-content-collections>
        <h2>{{ collectionSource.pages[0].title }}</h2>
        <p>{{ collectionSource.pages[0].description }}</p>
        <code>{{ collectionSource.pages[0].href }}</code>
        <p>{{ virtualCollectionSource.files.length }} generated page/meta files</p>
        <div [innerHTML]="transformedCollectionBody()"></div>
      </article>
    </div>

    <section class="card">
      <h2>{{ remoteDocument.frontmatter.title }}</h2>
      <ngxdocs-remote-mdx [document]="remoteDocument" />
    </section>

    <section class="card" data-typescript-docgen>
      <h2>TypeScript API table</h2>
      <ngxdocs-type-table [docs]="typeDocs" />
      <p>
        Build-time generator: <code>{{ generatedTypeName }}</code> with
        {{ generatedTypeEntries }} entries.
      </p>
      <ngxdocs-auto-type-table
        [generator]="autoTypeGenerator"
        type="{ title: string; basePath?: string }"
      />
      <p>
        <code>{{ ts2jsPluginName }}</code> output:
      </p>
      <pre><code>{{ ts2jsExample }}</code></pre>
    </section>

    <section class="card" data-executable-mdx>
      <h2>Executable MDX and collection pipeline</h2>
      <p>
        {{ runtimeSegments() }} runtime segments compiled with ESM scope and component bindings.
      </p>
      <p>{{ localRuntimeExports() }} exports restored by the serialized client renderer.</p>
      <p>{{ transformedTitle() }}</p>
      <p>
        {{ runtimeSource.files.length }} runtime store files from
        <code>{{ groupedCollection.doc.config.dir }}</code>
      </p>
      <pre><code>{{ generatedTypes }}</code></pre>
    </section>
  `,
})
export default class ContentSourcesPage {
  readonly localDocument = localDocument;
  readonly remoteDocument = remoteDocument;
  readonly collectionSource = collectionSource;
  readonly virtualCollectionSource = virtualCollectionSource;
  readonly typeDocs = typeDocs;
  readonly generatedTypeName = import.meta.env["NGX_DOCS_TYPESCRIPT_NAME"];
  readonly generatedTypeEntries = Number(import.meta.env["NGX_DOCS_TYPESCRIPT_ENTRIES"]);
  readonly autoTypeGenerator = {
    async generateDocumentation() {
      return [typeDocs];
    },
    async generateTypeTable() {
      return [typeDocs];
    },
  } as Generator;
  readonly ts2jsPluginName = "remarkTypeScriptToJavaScript";
  readonly ts2jsExample = import.meta.env["NGX_DOCS_TS2JS_SAMPLE"];
  readonly groupedCollection = groupedCollection;
  readonly runtimeSource = runtimeSource;
  readonly runtimeSegments = signal(0);
  readonly localRuntimeExports = signal(0);
  readonly transformedTitle = signal("Transforming collection…");
  readonly transformedCollectionBody = signal("");
  readonly generatedTypes = generateCollectionTypes({
    docs: { dir: "src/content", frontmatterType: "DocsFrontmatter" },
  });

  constructor() {
    void Promise.all([
      compileExecutableMdx(
        '---\ntitle: Executable\n---\nexport const product = "ngxdocs";\n\n# {{ product }} runtime',
      ),
      compileRemoteMdxRuntime({
        source: 'export const mode = "remote";\n\n## {{ mode }} MDX',
        filePath: "https://content.example/runtime.mdx",
      }),
    ]).then(([local, remote]) => {
      const restored = rendererFromSerialized(local.runtime).renderSync();
      this.localRuntimeExports.set(Object.keys(restored.exports).length);
      this.runtimeSegments.set(local.runtime.segments.length + remote.runtime.segments.length);
    });
    const transform = createTransformerPipeline<{ title: string }>([
      {
        name: "title",
        transform: (file, context) => ({ ...file, title: `${context.collection}: ${file.title}` }),
      },
    ]);
    void transform([{ title: "Content transformers" }], "docs").then(([file]) =>
      this.transformedTitle.set(file.title),
    );
    void transformMDX(
      {
        _meta: { filePath: "adapters/runtime.mdx" },
        content: "## Content Collections runtime\n\nCached and compiled for Angular.",
      },
      { cache: async (key, factory) => factory(key) },
    ).then((document) => this.transformedCollectionBody.set(document.body));
    inject(DocSeo).apply(
      "content-sources",
      {
        title: "Content sources and TypeScript API docs",
        description:
          "Live local Markdown, remote MDX, Content Collections, and TypeScript documentation packages.",
      },
      null,
    );
  }
}
