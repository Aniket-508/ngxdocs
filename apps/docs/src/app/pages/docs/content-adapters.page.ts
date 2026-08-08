import { AsyncPipe } from "@angular/common";
import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { parseToc, type BaseHubRichTextNode } from "@ngxdocs/basehub";
import { createNotionFileUrlResolver } from "@ngxdocs/notion/file";
import { NotionRenderer, renderNotionBlocksToHtml } from "@ngxdocs/notion/renderer";
import { blocksToTableOfContents, type NotionBlock } from "@ngxdocs/notion/source";
import {
  createSanitySource,
  portableTextToToc,
  renderPortableTextToHtml,
  type SanityPortableTextBlock,
} from "@ngxdocs/sanity";
import { renderToc as renderSanityToc } from "@ngxdocs/sanity/client";
import { rendererFromSerialized } from "ngxdocs-obsidian/client";
import { transformObsidianMarkdown } from "ngxdocs-obsidian/transform";
import { ObsidianCallout, ObsidianCalloutBody, ObsidianCalloutTitle } from "ngxdocs-obsidian/ui";
import { DocSeo } from "../../seo";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AsyncPipe, NotionRenderer, ObsidianCallout, ObsidianCalloutBody, ObsidianCalloutTitle],
  styles: `
    :host {
      display: grid;
      gap: 1.5rem;
    }
    .grid {
      display: grid;
      gap: 1rem;
      grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
    }
    .card {
      border: 1px solid var(--border);
      border-radius: 0.75rem;
      padding: 1rem;
      overflow: auto;
    }
    pre {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }
    code {
      font-family: var(--font-mono);
    }
  `,
  template: `
    <article class="prose max-w-none" data-content-adapters>
      <h1>Content adapters</h1>
      <p class="lead">
        Native ngxdocs sources and render normalization for BaseHub, Notion, Sanity, and Obsidian.
      </p>
    </article>

    <section class="grid">
      <article class="card" data-basehub-adapter>
        <h2>BaseHub</h2>
        <p>Rich-text TOC plus cached source and signed webhook invalidation.</p>
        <strong>{{ basehubToc.length }}</strong> linked headings
        <pre><code>{{ json(basehubToc) }}</code></pre>
      </article>
      <article class="card" data-notion-adapter>
        <h2>Notion</h2>
        <p>Paginated data sources, recursive blocks, concurrency limits, and Angular rendering.</p>
        <ngxdocs-notion-renderer [blocks]="notionBlocks" />
        <pre><code>{{ notionHtml }}</code></pre>
        <small>{{ notionToc.length }} heading in the live fixture</small>
        <small> · signed asset route: {{ notionFileUrl }}</small>
      </article>
      <article class="card" data-sanity-adapter>
        <h2>Sanity</h2>
        <p>GROQ sources, Portable Text, images, structured data, and generated TOCs.</p>
        <pre><code>{{ sanityHtml }}</code></pre>
        <small>
          {{ sanityToc.length }} heading in the live fixture; virtual source:
          {{ (sanityFiles | async)?.[0]?.path }}
        </small>
      </article>
      <article class="card" data-obsidian-adapter>
        <h2>Obsidian</h2>
        <p>
          Vault aliases, wikilinks, embeds, callouts, comments, block IDs, and cache invalidation.
        </p>
        <ngxdocs-obsidian-callout type="tip">
          <ngxdocs-obsidian-callout-title>Angular-native callout</ngxdocs-obsidian-callout-title>
          <ngxdocs-obsidian-callout-body>
            Restored from the serializable vault renderer.
          </ngxdocs-obsidian-callout-body>
        </ngxdocs-obsidian-callout>
        <pre><code>{{ obsidian.markdown }}</code></pre>
        <small>{{ obsidianRendered }}</small>
      </article>
    </section>
  `,
})
export default class ContentAdaptersPage {
  private readonly basehub: BaseHubRichTextNode = {
    type: "orderedList",
    content: [
      {
        type: "listItem",
        content: [
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: "Install Angular",
                marks: [{ type: "link", attrs: { href: "#install" } }],
              },
            ],
          },
        ],
      },
    ],
  };
  readonly notionBlocks: NotionBlock[] = [
    {
      id: "overview",
      type: "heading_2",
      heading_2: { rich_text: [{ plain_text: "Notion overview" }] },
    },
    {
      id: "body",
      type: "paragraph",
      paragraph: { rich_text: [{ plain_text: "Fetched recursively." }] },
    },
  ];
  private readonly sanityBlocks: SanityPortableTextBlock[] = [
    {
      _type: "block",
      style: "h2",
      level: 2,
      _key: "portable-text",
      children: [{ _type: "span", text: "Portable Text" }],
    },
    {
      _type: "block",
      style: "normal",
      children: [{ _type: "span", text: "Rendered for Angular." }],
    },
  ];
  readonly basehubToc = parseToc({
    node: this.basehub,
    render: (node) => node.text ?? "",
  });
  readonly notionToc = blocksToTableOfContents(this.notionBlocks);
  readonly notionHtml = renderNotionBlocksToHtml(this.notionBlocks);
  readonly notionFileUrl = createNotionFileUrlResolver({
    pageId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  })({
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    type: "image",
    image: {
      type: "file",
      file: { url: "https://files.notion-static.com/image?X-Amz-Signature=fixture" },
    },
  });
  readonly sanityToc = portableTextToToc(this.sanityBlocks);
  readonly sanityClientToc = renderSanityToc({
    toc: this.sanityBlocks,
    render: (block) => block._key ?? "",
  });
  readonly sanityHtml = renderPortableTextToHtml(this.sanityBlocks);
  private readonly sanitySource = createSanitySource({
    docType: "documentation",
    sanityFetch: async <T>() => ({
      data: [
        {
          _id: "portable-text",
          _type: "documentation",
          title: "Portable Text",
          slug: { current: "adapters/sanity" },
        },
      ] as T,
    }),
  });
  readonly sanityFiles = this.sanitySource.files();
  readonly obsidian = transformObsidianMarkdown(
    "> [!TIP] Angular native\n> Adapters emit the same source contract.\n\n[[Source API|Read the source guide]]",
    { resolveLink: () => ({ slug: "docs/core-concepts/source-api", title: "Source API" }) },
  );
  readonly obsidianRendered = rendererFromSerialized({
    filePath: "content-adapters.md",
    markdown: this.obsidian.markdown,
  }).renderSync().body;
  readonly json = (value: unknown): string => JSON.stringify(value, null, 2);

  constructor() {
    inject(DocSeo).apply(
      "content-adapters",
      {
        title: "Content adapters",
        description: "BaseHub, Notion, Sanity, and Obsidian sources for Angular documentation.",
      },
      null,
    );
  }
}
