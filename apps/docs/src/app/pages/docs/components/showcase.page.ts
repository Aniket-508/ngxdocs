import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { Accordion } from "ngxdocs-ui/components/accordion";
import { Callout } from "ngxdocs-ui/components/callout";
import { Card, Cards } from "ngxdocs-ui/components/card";
import { CodeBlock } from "ngxdocs-ui/components/codeblock";
import { DynamicCodeBlock } from "ngxdocs-ui/components/dynamic-codeblock";
import { FileEntry, Files } from "ngxdocs-ui/components/files";
import { Heading } from "ngxdocs-ui/components/heading";
import { ImageZoom } from "ngxdocs-ui/components/image-zoom";
import { InlineToc } from "ngxdocs-ui/components/inline-toc";
import { Step, Steps } from "ngxdocs-ui/components/steps";
import { Tab, Tabs } from "ngxdocs-ui/components/tabs";
import { TypeTable, type TypeTableEntry } from "ngxdocs-ui/components/type-table";
import { NavigationMenu } from "ngxdocs-ui/components/ui/navigation-menu";
import { PageActions } from "ngxdocs-ui/page";
import { DocSeo } from "../../../seo";

@Component({
  imports: [
    Accordion,
    Callout,
    Card,
    Cards,
    CodeBlock,
    DynamicCodeBlock,
    FileEntry,
    Files,
    Heading,
    ImageZoom,
    InlineToc,
    NavigationMenu,
    PageActions,
    Step,
    Steps,
    Tab,
    Tabs,
    TypeTable,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="prose max-w-none">
      <header class="mb-8">
        <h1>Live component showcase</h1>
        <p>These components are imported from the publishable <code>ngxdocs-ui</code> package.</p>
      </header>

      <ngxdocs-callout type="tip" title="Angular native">
        Every primitive uses standalone components, signals, semantic markup, and content
        projection.
      </ngxdocs-callout>

      <h2>Cards</h2>
      <ngxdocs-cards>
        <ngxdocs-card
          title="Core"
          description="Headless sources and page trees."
          href="/docs/core-concepts/source-api"
        />
        <ngxdocs-card
          title="OpenAPI"
          description="Generated API reference pages."
          href="/docs/api-reference"
        />
      </ngxdocs-cards>

      <h2>Steps</h2>
      <ngxdocs-steps>
        <ngxdocs-step title="Install">Add the workspace packages.</ngxdocs-step>
        <ngxdocs-step title="Configure">Register the core and content providers.</ngxdocs-step>
        <ngxdocs-step title="Publish">Prerender the Analog application.</ngxdocs-step>
      </ngxdocs-steps>

      <h2>Tabs</h2>
      <ngxdocs-tabs label="Package manager">
        <ngxdocs-tab label="pnpm"
          ><ngxdocs-code-block language="bash" code="pnpm add ngxdocs-core ngxdocs-ui"
        /></ngxdocs-tab>
        <ngxdocs-tab label="npm"
          ><ngxdocs-code-block language="bash" code="npm install ngxdocs-core ngxdocs-ui"
        /></ngxdocs-tab>
      </ngxdocs-tabs>

      <h2>File tree</h2>
      <ngxdocs-files>
        <ngxdocs-file name="packages/core/src/index.ts" />
        <ngxdocs-file name="packages/ui/src/index.ts" />
        <ngxdocs-file name="apps/docs/src/app/app.config.ts" />
      </ngxdocs-files>

      <h2>Configuration table</h2>
      <ngxdocs-type-table [entries]="entries" />

      <h2>Accordion</h2>
      <ngxdocs-accordion title="Why standalone components?" [open]="true">
        They compose directly in Analog file routes and preserve Angular dependency injection.
      </ngxdocs-accordion>

      <h2>Advanced inventory</h2>
      <ngxdocs-heading id="advanced-heading" [level]="3">Anchored heading</ngxdocs-heading>
      <ngxdocs-inline-toc [items]="tocItems" />
      <ngxdocs-navigation-menu [items]="navigation" />
      <ngxdocs-dynamic-code-block language="ts" [code]="dynamicCode" title="Async code" />
      <ngxdocs-image-zoom
        src="/analog.svg"
        alt="Analog documentation mark"
        [width]="320"
        [height]="160"
      />
      <ngxdocs-page-actions
        [page]="pageMarkdown"
        markdownUrl="/docs/components/showcase.md"
        editUrl="https://github.com/analogjs/analog"
        pageUrl="/docs/components/showcase"
        exportUrl="/llms.txt"
      />
    </article>
  `,
})
export default class ComponentShowcasePage {
  readonly pageMarkdown =
    "# Live component showcase\n\nInteractive Angular documentation components.";
  readonly dynamicCode = Promise.resolve(`const docs = provideNgxDocs({ layout: "glass" });`);
  readonly tocItems = [{ id: "advanced-heading", text: "Anchored heading", level: 3 }];
  readonly navigation = [
    { label: "API reference", href: "/docs/api-reference", description: "OpenAPI playground" },
    { label: "GraphQL", href: "/docs/graphql", description: "Schema explorer" },
  ];
  readonly entries: ReadonlyArray<TypeTableEntry> = [
    { name: "brand", type: "DocsBrandConfig", description: "Header identity.", required: true },
    { name: "search", type: "DocsSearchConfig", description: "Local or Algolia search." },
    { name: "layout", type: "docs | flux | glass | notebook", default: "docs" },
  ];

  constructor() {
    inject(DocSeo).apply(
      "components/showcase",
      {
        title: "Live component showcase",
        description: "Interactive Angular components exported from the publishable UI package.",
      },
      null,
    );
  }
}
