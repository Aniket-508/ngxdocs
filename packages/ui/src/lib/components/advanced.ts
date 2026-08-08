import { ChangeDetectionStrategy, Component, effect, input, signal } from "@angular/core";
import type { RepositoryMetadata } from "ngxdocs-core";

export const UI_COMPONENT_INVENTORY = [
  "accordion",
  "banner",
  "button",
  "callout",
  "card",
  "code-block",
  "collapsible",
  "dynamic-code-block",
  "files",
  "github-info",
  "heading",
  "image-zoom",
  "inline-toc",
  "navigation-menu",
  "page-actions",
  "popover",
  "scroll-area",
  "steps",
  "tabs",
  "toc",
  "type-table",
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
  selector: "ngxdocs-dynamic-code-block",
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-code-block ngxdocs-dynamic-code-block" },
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
  readonly code = input.required<string | Promise<string> | (() => string | Promise<string>)>();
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
      void value.then((code) => this.resolved.set(code)).finally(() => this.loading.set(false));
    });
  }
}

@Component({
  selector: "ngxdocs-github-info",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-github-info" },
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
  selector: "ngxdocs-heading",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-heading" },
  template: `
    @switch (level()) {
      @case (1) {
        <h1 [id]="id()">
          <ng-content /> <a [href]="'#' + id()" aria-label="Copy anchor link">#</a>
        </h1>
      }
      @case (2) {
        <h2 [id]="id()">
          <ng-content /> <a [href]="'#' + id()" aria-label="Copy anchor link">#</a>
        </h2>
      }
      @case (3) {
        <h3 [id]="id()">
          <ng-content /> <a [href]="'#' + id()" aria-label="Copy anchor link">#</a>
        </h3>
      }
      @case (4) {
        <h4 [id]="id()">
          <ng-content /> <a [href]="'#' + id()" aria-label="Copy anchor link">#</a>
        </h4>
      }
      @case (5) {
        <h5 [id]="id()">
          <ng-content /> <a [href]="'#' + id()" aria-label="Copy anchor link">#</a>
        </h5>
      }
      @default {
        <h6 [id]="id()">
          <ng-content /> <a [href]="'#' + id()" aria-label="Copy anchor link">#</a>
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
  selector: "ngxdocs-image-zoom",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-image-zoom" },
  template: `
    <button type="button" class="ngxdocs-image-zoom-trigger" (click)="open.set(true)">
      <img [src]="src()" [alt]="alt()" [width]="width()" [height]="height()" />
    </button>
    @if (open()) {
      <div
        class="ngxdocs-image-zoom-backdrop"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="alt()"
      >
        <button type="button" aria-label="Close image" (click)="open.set(false)">×</button>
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
  selector: "ngxdocs-inline-toc",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-inline-toc" },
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
  selector: "ngxdocs-navigation-menu",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-navigation-menu" },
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
  selector: "ngxdocs-page-actions",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-page-actions" },
  template: `
    @if (markdownUrl()) {
      <a [href]="markdownUrl()">View as Markdown</a>
    }
    @if (editUrl()) {
      <a [href]="editUrl()" target="_blank" rel="noopener">Edit on GitHub</a>
    }
    @for (agent of agents(); track agent.label) {
      <a [href]="agent.href" target="_blank" rel="noopener">{{ agent.label }}</a>
    }
    <button type="button" (click)="copyUrl()">{{ copied() ? "Copied" : "Copy link" }}</button>
  `,
})
export class PageActions {
  readonly markdownUrl = input<string>();
  readonly editUrl = input<string>();
  readonly pageUrl = input<string>();
  readonly agents = input<readonly { label: string; href: string }[]>([]);
  readonly copied = signal(false);

  async copyUrl(): Promise<void> {
    const url = this.pageUrl() ?? (typeof location === "undefined" ? "" : location.href);
    if (!url || typeof navigator === "undefined" || !navigator.clipboard) return;
    await navigator.clipboard.writeText(url);
    this.copied.set(true);
  }
}

@Component({
  selector: "ngxdocs-button",
  host: { class: "ngxdocs-button" },
  template: `<button [type]="type()" [disabled]="disabled()"><ng-content /></button>`,
})
export class Button {
  readonly type = input<"button" | "submit" | "reset">("button");
  readonly disabled = input(false);
}

@Component({
  selector: "ngxdocs-collapsible",
  host: { class: "ngxdocs-collapsible" },
  template: `<button type="button" [attr.aria-expanded]="open()" (click)="open.set(!open())">
      {{ label() }}
    </button>
    @if (open()) {
      <div><ng-content /></div>
    }`,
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
  selector: "ngxdocs-popover",
  host: { class: "ngxdocs-popover" },
  template: `<button type="button" [attr.aria-expanded]="open()" (click)="open.set(!open())">
      {{ label() }}
    </button>
    @if (open()) {
      <div role="dialog"><ng-content /></div>
    }`,
})
export class Popover {
  readonly label = input("Open");
  readonly open = signal(false);
}

@Component({
  selector: "ngxdocs-scroll-area",
  host: { class: "ngxdocs-scroll-area", tabindex: "0" },
  template: `<ng-content />`,
})
export class ScrollArea {}
