import { CdkMenuModule } from "@angular/cdk/menu";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  signal,
} from "@angular/core";
import { NgIcon, provideIcons } from "@ng-icons/core";
import {
  lucideCheck,
  lucideChevronDown,
  lucideChevronRight,
  lucideCopy,
  lucideDownload,
  lucideMessageCircle,
  lucidePlug,
  lucideX,
} from "@ng-icons/lucide";
import { BaseButton, BaseCollapsible, BasePopover } from "@ngxdocs/base-ui";
import type { RepositoryMetadata } from "ngxdocs-core";

import { PageActionIcon } from "./page-action-icon";
import type { PageActionIconName } from "./page-action-icon";

export const UI_COMPONENT_INVENTORY = [
  "accordion",
  "api-card",
  "api-cards",
  "auto-type-table",
  "banner",
  "badge",
  "beta-notice",
  "breadcrumb",
  "breadcrumb-item",
  "changelog",
  "changelog-entry",
  "button",
  "callout",
  "card",
  "code-sandbox",
  "code-block",
  "color-swatch",
  "color-swatches",
  "column",
  "columns",
  "collapsible",
  "comments",
  "deprecation-notice",
  "diff",
  "diff-line",
  "dynamic-code-block",
  "expandable",
  "files",
  "footnote",
  "footnotes",
  "github-info",
  "heading",
  "image-zoom",
  "inline-toc",
  "mermaid",
  "navigation-menu",
  "page-actions",
  "panel",
  "popover",
  "prompt",
  "scroll-area",
  "stackblitz",
  "steps",
  "tabs",
  "tile",
  "tiles",
  "toc",
  "tooltip",
  "type-table",
  "visibility",
  "youtube",
] as const;

export type UiComponentName = (typeof UI_COMPONENT_INVENTORY)[number];

export const themeNames = [
  "aspen",
  "black",
  "catppuccin",
  "dusk",
  "emerald",
  "neutral",
  "ocean",
  "purple",
  "ruby",
  "shadcn",
  "solar",
  "vitepress",
] as const;

export type NgxdocsTheme = (typeof themeNames)[number];

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-code-block ngxdocs-dynamic-code-block" },
  imports: [],
  selector: "ngxdocs-dynamic-code-block",
  template: `
    <div class="ngxdocs-code-header">
      <span>{{ title() || language() }}</span>
      @if (loading()) {
        <span>Loading…</span>
      }
    </div>
    <pre><code [attr.data-language]="language()">{{ resolved() }}</code></pre>
  `,
})
export class DynamicCodeBlock {
  readonly code = input.required<
    string | Promise<string> | (() => string | Promise<string>)
  >();
  readonly language = input("text");
  readonly title = input<string>();
  readonly resolved = signal("");
  readonly loading = signal(false);

  constructor() {
    effect(() => {
      const source = this.code();
      const value = typeof source === "function" ? source() : source;
      if (typeof value === "string") {
        this.resolved.set(value);
        return;
      }
      this.loading.set(true);
      void value
        .then((code) => this.resolved.set(code))
        .finally(() => this.loading.set(false));
    });
  }
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-github-info" },
  selector: "ngxdocs-github-info",
  template: `
    <a [href]="repository().url" target="_blank" rel="noopener">
      <strong>{{ repository().owner }}/{{ repository().repository }}</strong>
      @if (repository().description) {
        <span>{{ repository().description }}</span>
      }
      <small>
        ★ {{ repository().stars }} · forks {{ repository().forks }} · issues
        {{ repository().issues }}
      </small>
    </a>
  `,
})
export class GitHubInfo {
  readonly repository = input.required<RepositoryMetadata>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-heading" },
  selector: "ngxdocs-heading",
  template: `
    @switch (level()) {
      @case (1) {
        <h1 [id]="id()">
          <ng-content />
          <a [href]="'#' + id()" aria-label="Copy anchor link">#</a>
        </h1>
      }
      @case (2) {
        <h2 [id]="id()">
          <ng-content />
          <a [href]="'#' + id()" aria-label="Copy anchor link">#</a>
        </h2>
      }
      @case (3) {
        <h3 [id]="id()">
          <ng-content />
          <a [href]="'#' + id()" aria-label="Copy anchor link">#</a>
        </h3>
      }
      @case (4) {
        <h4 [id]="id()">
          <ng-content />
          <a [href]="'#' + id()" aria-label="Copy anchor link">#</a>
        </h4>
      }
      @case (5) {
        <h5 [id]="id()">
          <ng-content />
          <a [href]="'#' + id()" aria-label="Copy anchor link">#</a>
        </h5>
      }
      @default {
        <h6 [id]="id()">
          <ng-content />
          <a [href]="'#' + id()" aria-label="Copy anchor link">#</a>
        </h6>
      }
    }
  `,
})
export class Heading {
  readonly id = input.required<string>();
  readonly level = input<1 | 2 | 3 | 4 | 5 | 6>(2);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-image-zoom" },
  imports: [NgIcon],
  providers: [provideIcons({ lucideX })],
  selector: "ngxdocs-image-zoom",
  template: `
    <button
      type="button"
      class="ngxdocs-image-zoom-trigger"
      (click)="open.set(true)"
    >
      <img [src]="src()" [alt]="alt()" [width]="width()" [height]="height()" />
    </button>
    @if (open()) {
      <div
        class="ngxdocs-image-zoom-backdrop"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="alt()"
      >
        <button
          type="button"
          aria-label="Close image"
          (click)="open.set(false)"
        >
          <ng-icon name="lucideX" aria-hidden="true" />
        </button>
        <img [src]="src()" [alt]="alt()" />
      </div>
    }
  `,
})
export class ImageZoom {
  readonly src = input.required<string>();
  readonly alt = input.required<string>();
  readonly width = input<number>();
  readonly height = input<number>();
  readonly open = signal(false);
}

export interface InlineTocItem {
  readonly id: string;
  readonly text: string;
  readonly level?: number;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-inline-toc" },
  selector: "ngxdocs-inline-toc",
  template: `
    <nav [attr.aria-label]="label()">
      <strong>{{ label() }}</strong>
      <ol>
        @for (item of items(); track item.id) {
          <li [style.--toc-depth]="(item.level ?? 2) - 2">
            <a [href]="'#' + item.id">{{ item.text }}</a>
          </li>
        }
      </ol>
    </nav>
  `,
})
export class InlineToc {
  readonly label = input("Table of Contents");
  readonly items = input.required<readonly InlineTocItem[]>();
}

export interface NavigationMenuItem {
  readonly label: string;
  readonly href: string;
  readonly description?: string;
  readonly external?: boolean;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-navigation-menu" },
  selector: "ngxdocs-navigation-menu",
  template: `
    <nav [attr.aria-label]="label()">
      @for (item of items(); track item.href) {
        <a
          [href]="item.href"
          [target]="item.external ? '_blank' : null"
          [rel]="item.external ? 'noopener' : null"
        >
          <strong>{{ item.label }}</strong>
          @if (item.description) {
            <small>{{ item.description }}</small>
          }
        </a>
      }
    </nav>
  `,
})
export class NavigationMenu {
  readonly label = input("Main navigation");
  readonly items = input.required<readonly NavigationMenuItem[]>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-page-actions" },
  imports: [CdkMenuModule, NgIcon, PageActionIcon],
  providers: [
    provideIcons({
      lucideCheck,
      lucideChevronDown,
      lucideChevronRight,
      lucideCopy,
      lucideDownload,
      lucideMessageCircle,
      lucidePlug,
    }),
  ],
  selector: "ngxdocs-page-actions",
  template: `
    <div class="ngxdocs-page-actions-split">
      <button
        type="button"
        class="ngxdocs-page-actions-copy"
        [disabled]="copying()"
        (click)="copyPage()"
      >
        @if (copied()) {
          <ng-icon name="lucideCheck" aria-hidden="true" />
        } @else {
          <ng-icon name="lucideCopy" aria-hidden="true" />
        }
        <span>{{ copied() ? "Copied" : "Copy Page" }}</span>
      </button>
      <button
        type="button"
        class="ngxdocs-page-actions-trigger"
        aria-label="Open page actions"
        [cdkMenuTriggerFor]="actionsMenu"
      >
        <ng-icon name="lucideChevronDown" aria-hidden="true" />
      </button>
    </div>

    <ng-template #actionsMenu>
      <div cdkMenu class="ngxdocs-page-actions-menu" aria-label="Page actions">
        @if (markdownUrl()) {
          <a
            cdkMenuItem
            [href]="markdownUrl()"
            target="_blank"
            rel="noopener noreferrer"
          >
            <ngxdocs-page-action-icon name="markdown" />
            <span>View as Markdown</span>
          </a>
        }
        @if (editUrl()) {
          <a
            cdkMenuItem
            [href]="editUrl()"
            target="_blank"
            rel="noopener noreferrer"
          >
            <ngxdocs-page-action-icon name="github" />
            <span>Edit on GitHub</span>
          </a>
        }
        <a
          cdkMenuItem
          [href]="promptUrl('https://cursor.com/link/prompt', 'text')"
          target="_blank"
          rel="noopener noreferrer"
        >
          <ngxdocs-page-action-icon name="cursor" />
          <span>Open in Cursor</span>
        </a>
        <button type="button" cdkMenuItem [cdkMenuTriggerFor]="chatMenu">
          <ng-icon name="lucideMessageCircle" aria-hidden="true" />
          <span>Open in Chat</span>
          <ng-icon
            class="ngxdocs-page-actions-end-icon"
            name="lucideChevronRight"
            aria-hidden="true"
          />
        </button>
        @if (mcpUrl()) {
          <a cdkMenuItem [href]="mcpUrl()">
            <ng-icon name="lucidePlug" aria-hidden="true" />
            <span>Connect to MCP</span>
          </a>
        }
        @if (exportUrl()) {
          <a cdkMenuItem [href]="exportUrl()" download>
            <ng-icon name="lucideDownload" aria-hidden="true" />
            <span>Export</span>
          </a>
        }
      </div>
    </ng-template>

    <ng-template #chatMenu>
      <div cdkMenu class="ngxdocs-page-actions-menu" aria-label="Open in Chat">
        @for (chat of chatActions; track chat.name) {
          <a
            cdkMenuItem
            [href]="promptUrl(chat.baseUrl, chat.parameter)"
            target="_blank"
            rel="noopener noreferrer"
          >
            <ngxdocs-page-action-icon [name]="chat.icon" />
            <span>{{ chat.label }}</span>
          </a>
        }
      </div>
    </ng-template>
  `,
})
export class PageActions {
  readonly page = input<string>();
  readonly markdownUrl = input<string>();
  readonly editUrl = input<string>();
  readonly pageUrl = input<string>();
  readonly mcpUrl = input<string>();
  readonly exportUrl = input<string>();
  readonly copied = signal(false);
  readonly copying = signal(false);

  readonly resolvedPageUrl = computed(() => {
    const configured = this.pageUrl();
    if (typeof location === "undefined") {
      return configured ?? "";
    }
    return configured
      ? new URL(configured, location.origin).href
      : location.href;
  });

  readonly chatActions: readonly {
    name: string;
    label: string;
    icon: PageActionIconName;
    baseUrl: string;
    parameter?: string;
  }[] = [
    { baseUrl: "https://v0.dev", icon: "v0", label: "Open in v0", name: "v0" },
    {
      baseUrl: "https://chatgpt.com",
      icon: "chatgpt",
      label: "Open in ChatGPT",
      name: "chatgpt",
    },
    {
      baseUrl: "https://claude.ai/new",
      icon: "claude",
      label: "Open in Claude",
      name: "claude",
    },
    {
      baseUrl: "https://perplexity.ai",
      icon: "perplexity",
      label: "Open in Perplexity",
      name: "perplexity",
    },
    {
      baseUrl: "https://gemini.google.com/app",
      icon: "gemini",
      label: "Open in Gemini",
      name: "gemini",
    },
    {
      baseUrl: "https://grok.com",
      icon: "grok",
      label: "Open in Grok",
      name: "grok",
    },
    {
      baseUrl: "https://scira.ai/",
      icon: "scira",
      label: "Open in Scira AI",
      name: "scira",
    },
  ];

  promptUrl(baseUrl: string, parameter = "q"): string {
    const prompt = `I'm looking at this ngxdocs documentation: ${this.resolvedPageUrl()}.
Help me understand how to use it. Be ready to explain concepts, give examples, or help debug based on it.
`;
    return `${baseUrl}?${new URLSearchParams({ [parameter]: prompt })}`;
  }

  async copyPage(): Promise<void> {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }

    this.copying.set(true);
    try {
      let content = this.page();
      if (content === undefined && this.markdownUrl()) {
        const response = await fetch(this.markdownUrl()!);
        if (!response.ok) {
          throw new Error(`Unable to load page Markdown (${response.status})`);
        }
        content = await response.text();
      }
      if (content === undefined) {
        return;
      }
      await navigator.clipboard.writeText(content);
      this.copied.set(true);
    } finally {
      this.copying.set(false);
    }
  }
}

@Component({
  host: { class: "ngxdocs-button" },
  imports: [BaseButton],
  selector: "ngxdocs-button",
  template: `<ngxdocs-base-button [type]="type()" [disabled]="disabled()">
    <ng-content />
  </ngxdocs-base-button>`,
})
export class Button {
  readonly type = input<"button" | "submit" | "reset">("button");
  readonly disabled = input(false);
}

@Component({
  host: { class: "ngxdocs-collapsible" },
  imports: [BaseCollapsible],
  selector: "ngxdocs-collapsible",
  template: `<ngxdocs-base-collapsible
    [title]="label()"
    [open]="open()"
    (openChange)="open.set($event)"
  >
    <ng-content />
  </ngxdocs-base-collapsible>`,
})
export class Collapsible {
  readonly label = input("Toggle");
  readonly initialOpen = input(false);
  readonly open = signal(false);
  constructor() {
    effect(() => this.open.set(this.initialOpen()));
  }
}

@Component({
  host: { class: "ngxdocs-popover" },
  imports: [BasePopover],
  selector: "ngxdocs-popover",
  template: `<ngxdocs-base-popover [label]="label()"
    ><ng-content
  /></ngxdocs-base-popover>`,
})
export class Popover {
  readonly label = input("Open");
}

@Component({
  host: { class: "ngxdocs-scroll-area", tabindex: "0" },
  selector: "ngxdocs-scroll-area",
  template: `<ng-content />`,
})
export class ScrollArea {}
