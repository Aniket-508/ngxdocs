import { ChangeDetectionStrategy, Component, inject, input, signal } from "@angular/core";
import { compileMdx } from "@ngxdocs/satteri/compile";
import { rehypeToc } from "@ngxdocs/satteri/rehype-toc";
import { remarkHeading } from "@ngxdocs/satteri/remark-heading";
import { remarkLlms } from "@ngxdocs/satteri/remark-llms";
import { remarkStructure } from "@ngxdocs/satteri/remark-structure";
import { storyTranslations } from "@ngxdocs/story/i18n";
import type { TypeNode } from "@ngxdocs/story/type-tree";
import { CompiledStory as Story } from "@ngxdocs/story/vite/client";
import { createEpubPlan } from "ngxdocs-epub/plan";
import {
  Popup,
  PopupContent,
  PopupTrigger,
  TwoslashPopup,
  type TwoslashPopupValue,
} from "ngxdocs-twoslash/ui";
import { DocSeo } from "../../seo";

@Component({
  selector: "docs-demo-button",
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    button {
      border: 0;
      border-radius: 0.55rem;
      padding: 0.65rem 1rem;
      color: white;
      background: var(--brand);
      font-weight: 650;
    }
    button.neutral {
      background: #52525b;
    }
  `,
  template: `<button type="button" [class.neutral]="tone() === 'neutral'" [disabled]="disabled()">
    {{ label() }}
  </button>`,
})
class DemoButton {
  readonly label = input("Build docs");
  readonly tone = input<"brand" | "neutral">("brand");
  readonly disabled = input(false);
}

@Component({
  imports: [Popup, PopupContent, PopupTrigger, Story, TwoslashPopup],
  changeDetection: ChangeDetectionStrategy.OnPush,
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
    code,
    pre {
      font-family: var(--font-mono);
    }
  `,
  template: `
    <article class="prose max-w-none" data-authoring-toolkit>
      <h1>Authoring and export toolkit</h1>
      <p class="lead">
        Sätteri-compatible compilation, type-driven Angular stories, Twoslash insights, and real
        EPUB generation.
      </p>
    </article>

    <section class="grid">
      <article class="card" data-satteri-preset>
        <h2>Sätteri preset</h2>
        <p>Compiled Markdown output:</p>
        <pre><code>{{ compiledPreview() }}</code></pre>
        <p>{{ compiledMetadata() }}</p>
      </article>
      <article class="card" data-twoslash>
        <h2>Twoslash type insight</h2>
        <p>The rich Shiki renderer emits Angular popup, trigger, and content primitives.</p>
        <ngxdocs-popup [delay]="0">
          <ngxdocs-popup-trigger><code>framework</code></ngxdocs-popup-trigger>
          <ngxdocs-popup-content>
            <ngxdocs-twoslash-popup [value]="twoslash" />
          </ngxdocs-popup-content>
        </ngxdocs-popup>
      </article>
      <article class="card" data-epub-plan>
        <h2>EPUB 3 export</h2>
        <strong>{{ epubBytes }}</strong> byte build artifact · <code>{{ epubMagic }}</code> ZIP
        signature
        <p>The sample is generated from an ngxdocs source while Vite loads this docs app.</p>
        <h3>Archive plan</h3>
        <strong>{{ epubPlan.chapters.length }}</strong> chapters ·
        {{ epubPlan.files.length }} archive files
        <p>
          <code>{{ epubPlan.chapters[0].file }}</code>
        </p>
      </article>
    </section>

    <section class="card" data-story-controls>
      <h2>Interactive Angular story</h2>
      <p>{{ storyTranslationKeys }} translated control labels available.</p>
      <ngxdocs-story
        title="Button story"
        [component]="demoButton"
        [controls]="buttonControls"
        [args]="storyArgs()"
        (argsChange)="storyArgs.set($event)"
      />
    </section>
  `,
})
export default class AuthoringToolkitPage {
  readonly storyTranslationKeys = storyTranslations().keys.length;
  readonly demoButton = DemoButton;
  readonly storyArgs = signal<Record<string, unknown>>({
    label: "Build docs",
    tone: "brand",
    disabled: false,
  });
  readonly buttonControls: TypeNode = {
    type: "object",
    displayName: "ButtonArgs",
    properties: [
      { name: "label", required: true, type: { type: "string" } },
      {
        name: "tone",
        required: true,
        type: {
          type: "enum",
          members: [
            { label: "brand", value: "brand" },
            { label: "neutral", value: "neutral" },
          ],
        },
      },
      { name: "disabled", required: true, type: { type: "boolean" } },
    ],
  };
  readonly twoslash: TwoslashPopupValue = {
    text: 'const framework: "Angular"',
    documentation: "The inferred literal type produced by the Twoslash analyzer.",
  };
  readonly epubPlan = createEpubPlan("ngxdocs handbook", [
    { title: "Introduction", slug: "introduction" },
    { title: "Configuration", slug: "configuration" },
  ]);
  readonly epubBytes = Number(import.meta.env["NGX_DOCS_EPUB_BYTES"]);
  readonly epubMagic = import.meta.env["NGX_DOCS_EPUB_MAGIC"];
  readonly compiledPreview = signal("Compiling…");
  readonly compiledMetadata = signal("Collecting headings, TOC, structure, and LLM text…");

  constructor() {
    void compileMdx({
      source: "## Angular native\n\n:::note Ready\nPreset active.\n:::",
      transforms: [remarkHeading(), remarkLlms(), remarkStructure(), rehypeToc()],
    }).then((result) => {
      this.compiledPreview.set(result.html);
      this.compiledMetadata.set(
        `${(result.data["headings"] as unknown[]).length} heading · ${(result.data["toc"] as unknown[]).length} TOC item · structured + LLM exports`,
      );
    });
    inject(DocSeo).apply(
      "authoring-toolkit",
      {
        title: "Authoring and export toolkit",
        description:
          "Sätteri compilation, Angular stories, Twoslash type insights, and EPUB export.",
      },
      null,
    );
  }
}
