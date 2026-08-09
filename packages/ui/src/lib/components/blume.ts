import { isPlatformBrowser } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  input,
  signal,
} from "@angular/core";
import { DomSanitizer } from "@angular/platform-browser";
import type { SafeHtml, SafeResourceUrl } from "@angular/platform-browser";

import { TypeTable } from "./primitives";
import type { TypeTableEntry } from "./primitives";

export type BadgeVariant =
  | "default"
  | "accent"
  | "info"
  | "success"
  | "warning"
  | "danger"
  | "neutral";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[attr.data-variant]": "variant()", class: "ngxdocs-badge" },
  selector: "ngxdocs-badge",
  template: `<ng-content />`,
})
export class Badge {
  readonly variant = input<BadgeVariant>("default");
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-expandable" },
  selector: "ngxdocs-expandable",
  template: `
    <details [open]="open()">
      <summary>{{ title() }}</summary>
      <div class="ngxdocs-expandable-content"><ng-content /></div>
    </details>
  `,
})
export class Expandable {
  readonly title = input("Show more");
  readonly open = input(false);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-panel" },
  selector: "ngxdocs-panel",
  template: `
    @if (title()) {
      <strong class="ngxdocs-panel-title">{{ title() }}</strong>
    }
    <div class="ngxdocs-panel-content"><ng-content /></div>
  `,
})
export class Panel {
  readonly title = input<string>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[style.--ngxdocs-columns]": "columns()", class: "ngxdocs-columns" },
  selector: "ngxdocs-columns",
  template: `<ng-content />`,
})
export class Columns {
  readonly columns = input(2, { alias: "cols" });
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-column" },
  selector: "ngxdocs-column",
  template: `<ng-content />`,
})
export class Column {}

let tooltipSequence = 0;

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-tooltip" },
  selector: "ngxdocs-tooltip",
  template: `
    <span
      class="ngxdocs-tooltip-trigger"
      tabindex="0"
      [attr.aria-describedby]="id"
    >
      <ng-content />
    </span>
    <span class="ngxdocs-tooltip-content" role="tooltip" [id]="id">
      @if (headline()) {
        <strong>{{ headline() }}</strong>
      }
      <span>{{ tip() }}</span>
      @if (cta() && href()) {
        <a [href]="href()">{{ cta() }}</a>
      }
    </span>
  `,
})
export class Tooltip {
  readonly tip = input.required<string>();
  readonly headline = input<string>();
  readonly cta = input<string>();
  readonly href = input<string>();
  readonly id = `ngxdocs-tooltip-${++tooltipSequence}`;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-tiles" },
  selector: "ngxdocs-tiles",
  template: `<ng-content />`,
})
export class Tiles {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-tile" },
  selector: "ngxdocs-tile",
  template: `
    @if (href()) {
      <a class="ngxdocs-tile-inner" [href]="href()">
        <span class="ngxdocs-tile-media"><ng-content /></span>
        <span class="ngxdocs-tile-copy">
          <strong>{{ title() }}</strong>
          @if (description()) {
            <span>{{ description() }}</span>
          }
        </span>
      </a>
    } @else {
      <div class="ngxdocs-tile-inner">
        <span class="ngxdocs-tile-media"><ng-content /></span>
        <span class="ngxdocs-tile-copy">
          <strong>{{ title() }}</strong>
          @if (description()) {
            <span>{{ description() }}</span>
          }
        </span>
      </div>
    }
  `,
})
export class Tile {
  readonly title = input.required<string>();
  readonly description = input<string>();
  readonly href = input<string>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-prompt" },
  selector: "ngxdocs-prompt",
  template: `
    @if (description()) {
      <p>{{ description() }}</p>
    }
    <div class="ngxdocs-prompt-body">
      <code>{{ value() }}</code>
      <button type="button" (click)="copy()">
        {{ copied() ? "Copied" : "Copy" }}
      </button>
    </div>
  `,
})
export class Prompt {
  readonly value = input.required<string>();
  readonly description = input<string>();
  readonly copied = signal(false);

  async copy(): Promise<void> {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }
    await navigator.clipboard.writeText(this.value());
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1500);
  }
}

export type VisibilityAudience = "web" | "agents" | "all";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[attr.data-visibility]": "audience()", class: "ngxdocs-visibility" },
  selector: "ngxdocs-visibility",
  template: `<ng-content />`,
})
export class Visibility {
  readonly audience = input<VisibilityAudience>("web", { alias: "for" });
}

export type DiffLineType = "addition" | "deletion" | "context";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-diff" },
  selector: "ngxdocs-diff",
  template: `
    @if (title() || language()) {
      <header>
        <span>{{ title() }}</span>
        <small>{{ language() }}</small>
      </header>
    }
    <pre><code><ng-content /></code></pre>
  `,
})
export class Diff {
  readonly title = input<string>();
  readonly language = input<string>(undefined, { alias: "lang" });
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[attr.data-line]": "line()",
    "[attr.data-type]": "type()",
    class: "ngxdocs-diff-line",
  },
  selector: "ngxdocs-diff-line",
  template: `<ng-content />`,
})
export class DiffLine {
  readonly type = input<DiffLineType>("context");
  readonly line = input<number>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-youtube" },
  selector: "ngxdocs-youtube",
  template: `
    <figure>
      <div class="ngxdocs-embed-frame">
        <iframe
          [src]="src()"
          [title]="caption() || 'YouTube video ' + videoId()"
          loading="lazy"
          referrerpolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
        ></iframe>
      </div>
      @if (caption()) {
        <figcaption>{{ caption() }}</figcaption>
      }
    </figure>
  `,
})
export class YouTube {
  private readonly sanitizer = inject(DomSanitizer);
  readonly videoId = input.required<string>({ alias: "id" });
  readonly start = input(0);
  readonly caption = input<string>();
  readonly src = computed(() =>
    this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.youtube-nocookie.com/embed/${encodeURIComponent(this.videoId())}?start=${this.start()}`
    )
  );
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-auto-type-table" },
  imports: [TypeTable],
  selector: "ngxdocs-auto-type-table",
  template: `<ngxdocs-type-table [entries]="entries()" />`,
})
export class AutoTypeTable {
  readonly entries = input.required<readonly TypeTableEntry[]>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-color-swatches" },
  selector: "ngxdocs-color-swatches",
  template: `<ng-content />`,
})
export class ColorSwatches {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-color-swatch" },
  selector: "ngxdocs-color-swatch",
  template: `
    <span
      class="ngxdocs-color-swatch-preview"
      [style.background]="color()"
    ></span>
    <span class="ngxdocs-color-swatch-copy">
      @if (name()) {
        <strong>{{ name() }}</strong>
      }
      <code>{{ color() }}</code>
      @if (value()) {
        <small>{{ value() }}</small>
      }
    </span>
  `,
})
export class ColorSwatch {
  readonly color = input("#000000");
  readonly name = input<string>();
  readonly value = input<string>();
}

let mermaidSequence = 0;

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-mermaid" },
  selector: "ngxdocs-mermaid",
  template: `
    @if (rendered()) {
      <div class="ngxdocs-mermaid-output" [innerHTML]="rendered()"></div>
    } @else {
      <pre class="ngxdocs-mermaid-source"><code>{{ source() }}</code></pre>
    }
  `,
})
export class Mermaid {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly sanitizer = inject(DomSanitizer);
  private renderVersion = 0;
  readonly source = input.required<string>();
  readonly rendered = signal<SafeHtml | null>(null);

  constructor() {
    effect(() => {
      const source = this.source();
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }
      const version = ++this.renderVersion;
      void this.render(source, version);
    });
  }

  private async render(source: string, version: number): Promise<void> {
    const { default: mermaid } = await import("mermaid");
    mermaid.initialize({
      securityLevel: "strict",
      startOnLoad: false,
      theme: "default",
    });
    const { svg } = await mermaid.render(
      `ngxdocs-mermaid-${++mermaidSequence}`,
      source
    );
    if (version === this.renderVersion) {
      this.rendered.set(this.sanitizer.bypassSecurityTrustHtml(svg));
    }
  }
}

@Directive()
abstract class EmbedBase {
  protected readonly sanitizer = inject(DomSanitizer);
  readonly src = input.required<string>();
  readonly title = input<string>();
  readonly height = input("500px");
  abstract readonly safeSrc: ReturnType<typeof computed<SafeResourceUrl>>;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-code-sandbox ngxdocs-live-embed" },
  selector: "ngxdocs-code-sandbox",
  template: `
    <iframe
      [src]="safeSrc()"
      [title]="title() || 'CodeSandbox'"
      [style.height]="height()"
      loading="lazy"
      sandbox="allow-forms allow-modals allow-popups allow-presentation allow-same-origin allow-scripts"
      allow="accelerometer; ambient-light-sensor; camera; encrypted-media; geolocation; gyroscope; microphone; midi; payment; usb; web-share"
    ></iframe>
  `,
})
export class CodeSandbox extends EmbedBase {
  readonly safeSrc = computed(() =>
    this.sanitizer.bypassSecurityTrustResourceUrl(this.src())
  );
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-stackblitz ngxdocs-live-embed" },
  selector: "ngxdocs-stackblitz",
  template: `
    <iframe
      [src]="safeSrc()"
      [title]="title() || 'StackBlitz'"
      [style.height]="height()"
      loading="lazy"
      sandbox="allow-forms allow-modals allow-popups allow-presentation allow-same-origin allow-scripts"
      allow="accelerometer; camera; encrypted-media; geolocation; gyroscope; microphone; payment; usb"
    ></iframe>
  `,
})
export class StackBlitz extends EmbedBase {
  readonly safeSrc = computed(() =>
    this.sanitizer.bypassSecurityTrustResourceUrl(this.src())
  );
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-changelog" },
  selector: "ngxdocs-changelog",
  template: `<ng-content />`,
})
export class Changelog {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-changelog-entry" },
  selector: "ngxdocs-changelog-entry",
  template: `
    <header>
      <strong>{{ version() }}</strong>
      @if (date()) {
        <time [attr.datetime]="date()">{{ date() }}</time>
      }
    </header>
    <div><ng-content /></div>
  `,
})
export class ChangelogEntry {
  readonly version = input.required<string>();
  readonly date = input<string>();
}

let footnotesSequence = 0;

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-footnotes" },
  selector: "ngxdocs-footnotes",
  template: `
    <section [attr.aria-labelledby]="labelId">
      <h2 [id]="labelId">{{ label() }}</h2>
      <ol>
        <ng-content />
      </ol>
    </section>
  `,
})
export class Footnotes {
  readonly label = input("Footnotes");
  readonly labelId = `ngxdocs-footnotes-${++footnotesSequence}`;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[attr.id]": "id()",
    class: "ngxdocs-footnote",
    role: "listitem",
  },
  selector: "ngxdocs-footnote",
  template: `<ng-content />
    @if (backlink()) {
      <a
        class="ngxdocs-footnote-backlink"
        [href]="backlink()"
        aria-label="Back to content"
        >↩</a
      >
    }`,
})
export class Footnote {
  readonly id = input.required<string>();
  readonly backlink = input<string>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-breadcrumb" },
  selector: "ngxdocs-breadcrumb",
  template: `<nav aria-label="Breadcrumb">
    <ol>
      <ng-content />
    </ol>
  </nav>`,
})
export class Breadcrumb {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-breadcrumb-item" },
  selector: "ngxdocs-breadcrumb-item",
  template: `
    <li>
      @if (href() && !current()) {
        <a [href]="href()"><ng-content /></a>
      } @else {
        <span [attr.aria-current]="current() ? 'page' : null"
          ><ng-content
        /></span>
      }
    </li>
  `,
})
export class BreadcrumbItem {
  readonly href = input<string>();
  readonly current = input(false);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-deprecation-notice", role: "note" },
  selector: "ngxdocs-deprecation-notice",
  template: `
    <span aria-hidden="true">⚠</span>
    <div>
      <strong>Deprecated</strong>
      @if (version()) {
        <span> since v{{ version() }}</span>
      }
      @if (replacementHref()) {
        <span
          >. Use
          <a [href]="replacementHref()">{{ replacementLabel() }}</a>
          instead.</span
        >
      }
      <ng-content />
    </div>
  `,
})
export class DeprecationNotice {
  readonly version = input<string>();
  readonly replacementHref = input<string>();
  readonly replacementLabel = input("the replacement API");
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-beta-notice", role: "note" },
  selector: "ngxdocs-beta-notice",
  template: `<span aria-hidden="true">◈</span>
    <div><strong>Beta</strong><ng-content /></div>`,
})
export class BetaNotice {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-api-cards" },
  selector: "ngxdocs-api-cards",
  template: `<ng-content />`,
})
export class ApiCards {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-api-card" },
  selector: "ngxdocs-api-card",
  template: `
    <a [href]="href()">
      <span>
        <strong>{{ title() }}</strong>
        <code [attr.data-method]="method().toLowerCase()">{{
          method().toUpperCase()
        }}</code>
      </span>
      @if (description()) {
        <small>{{ description() }}</small>
      }
    </a>
  `,
})
export class ApiCard {
  readonly href = input.required<string>();
  readonly method = input("GET");
  readonly title = input.required<string>();
  readonly description = input<string>();
}
