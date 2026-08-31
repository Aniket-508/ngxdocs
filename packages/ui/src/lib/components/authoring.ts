import { isPlatformBrowser } from "@angular/common";
import type { ElementRef } from "@angular/core";
import {
  ChangeDetectionStrategy,
  Component,
  PLATFORM_ID,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
  viewChild,
} from "@angular/core";
import { DomSanitizer } from "@angular/platform-browser";
import type { SafeHtml } from "@angular/platform-browser";
import {
  BrnCollapsible,
  BrnCollapsibleContent,
  BrnCollapsibleTrigger,
} from "@spartan-ng/brain/collapsible";

import { TypeTable } from "./primitives";
import type { TypeTableEntry } from "./primitives";

export type BadgeVariant =
  | "default"
  | "accent"
  | "success"
  | "warning"
  | "danger";
export type BadgeSize = "xs" | "sm" | "md" | "lg";
export type BadgeShape = "rounded" | "pill";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[attr.aria-disabled]": "disabled() || null",
    "[attr.data-color]": "color() || null",
    "[attr.data-shape]": "shape()",
    "[attr.data-size]": "size()",
    "[attr.data-stroke]": "stroke() || null",
    "[attr.data-variant]": "variant()",
    "[attr.title]": "tooltip() || null",
    "[style.--ngxdocs-badge-color]": "customColor()",
    class: "ngxdocs-badge",
  },
  selector: "ngxdocs-badge",
  template: `<ng-content />`,
})
export class Badge {
  readonly variant = input<BadgeVariant>("default");
  readonly color = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly shape = input<BadgeShape>("rounded");
  readonly size = input<BadgeSize>("md");
  readonly stroke = input(false, { transform: booleanAttribute });
  readonly tooltip = input<string>();
  readonly customColor = computed(() =>
    this.color()?.startsWith("#") ? this.color() : null
  );
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-expandable" },
  imports: [BrnCollapsible, BrnCollapsibleContent, BrnCollapsibleTrigger],
  selector: "ngxdocs-expandable",
  template: `
    <div brnCollapsible [expanded]="open()">
      <button brnCollapsibleTrigger type="button">
        <span>{{ title() }}</span>
        <span aria-hidden="true" class="ngxdocs-expandable-chevron">⌄</span>
      </button>
      <div brnCollapsibleContent class="ngxdocs-expandable-content">
        <ng-content />
      </div>
    </div>
  `,
})
export class Expandable {
  readonly title = input("Show more");
  readonly open = input(false, {
    alias: "defaultOpen",
    transform: booleanAttribute,
  });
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
        <a
          [href]="href()"
          [attr.rel]="external() ? 'noreferrer' : null"
          [attr.target]="external() ? '_blank' : null"
          >{{ cta() }}</a
        >
      }
    </span>
  `,
})
export class Tooltip {
  readonly tip = input.required<string>();
  readonly headline = input<string>();
  readonly cta = input<string>();
  readonly href = input<string>();
  readonly external = computed(() => /^https?:\/\//.test(this.href() ?? ""));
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
      <a
        class="ngxdocs-tile-inner"
        [href]="href()"
        [attr.rel]="external() ? 'noreferrer' : null"
        [attr.target]="external() ? '_blank' : null"
      >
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
  readonly external = computed(() => /^https?:\/\//.test(this.href() ?? ""));
}

export type PromptAction = "copy" | "cursor";
export type PromptActions = boolean | PromptAction | readonly PromptAction[];

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-prompt" },
  selector: "ngxdocs-prompt",
  template: `
    <div class="ngxdocs-prompt-body">
      @if (description()) {
        <p>{{ description() }}</p>
      }
      @if (enabledActions().size) {
        <div class="ngxdocs-prompt-actions">
          @if (enabledActions().has("copy")) {
            <button type="button" aria-label="Copy prompt" (click)="copy()">
              <span aria-live="polite">{{
                copied() ? "Copied" : "Copy prompt"
              }}</span>
            </button>
          }
          @if (enabledActions().has("cursor")) {
            <a aria-label="Open prompt in Cursor" [href]="cursorHref()">
              Open in Cursor
            </a>
          }
        </div>
      }
    </div>
    <div #content class="ngxdocs-prompt-content" hidden><ng-content /></div>
  `,
})
export class Prompt {
  private readonly content = viewChild<ElementRef<HTMLElement>>("content");
  readonly value = input<string>();
  readonly description = input<string>();
  readonly actions = input<PromptActions>(["copy"]);
  readonly copied = signal(false);
  readonly enabledActions = computed(() => {
    const actions = this.actions();
    if (actions === false) {
      return new Set<PromptAction>();
    }
    if (actions === true) {
      return new Set<PromptAction>(["copy"]);
    }
    return new Set<PromptAction>(Array.isArray(actions) ? actions : [actions]);
  });

  promptText(): string {
    return (
      this.value()?.trim() ??
      this.content()?.nativeElement.textContent?.trim() ??
      ""
    );
  }

  cursorHref(): string {
    return `cursor://anysphere.cursor-deeplink/prompt?text=${encodeURIComponent(this.promptText())}`;
  }

  async copy(): Promise<void> {
    const text = this.promptText();
    if (!text || typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }
    await navigator.clipboard.writeText(text);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1500);
  }
}

export type VisibilityAudience = "humans" | "agents" | "all" | "web";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[attr.data-visibility]": "audience()",
    "[attr.hidden]": "visibleOnWeb() ? null : ''",
    class: "ngxdocs-visibility",
  },
  selector: "ngxdocs-visibility",
  template: `<ng-content />`,
})
export class Visibility {
  readonly audience = input<VisibilityAudience>("humans", { alias: "for" });
  readonly visibleOnWeb = computed(() => this.audience() !== "agents");
}

export type DiffLineType = "addition" | "deletion" | "context";
export interface GeneratedDiffLine {
  readonly type: DiffLineType;
  readonly value: string;
  readonly oldLine?: number;
  readonly newLine?: number;
}

export function createDiffLines(
  before: string,
  after: string
): readonly GeneratedDiffLine[] {
  const oldLines = before.replaceAll("\r\n", "\n").split("\n");
  const newLines = after.replaceAll("\r\n", "\n").split("\n");
  const width = newLines.length + 1;
  const matrix = new Uint32Array((oldLines.length + 1) * width);
  for (let oldIndex = oldLines.length - 1; oldIndex >= 0; oldIndex -= 1) {
    for (let newIndex = newLines.length - 1; newIndex >= 0; newIndex -= 1) {
      const offset = oldIndex * width + newIndex;
      matrix[offset] =
        oldLines[oldIndex] === newLines[newIndex]
          ? matrix[(oldIndex + 1) * width + newIndex + 1] + 1
          : Math.max(
              matrix[(oldIndex + 1) * width + newIndex],
              matrix[oldIndex * width + newIndex + 1]
            );
    }
  }

  const lines: GeneratedDiffLine[] = [];
  let oldIndex = 0;
  let newIndex = 0;
  while (oldIndex < oldLines.length || newIndex < newLines.length) {
    if (
      oldIndex < oldLines.length &&
      newIndex < newLines.length &&
      oldLines[oldIndex] === newLines[newIndex]
    ) {
      lines.push({
        newLine: newIndex + 1,
        oldLine: oldIndex + 1,
        type: "context",
        value: oldLines[oldIndex],
      });
      oldIndex += 1;
      newIndex += 1;
    } else if (
      newIndex < newLines.length &&
      (oldIndex === oldLines.length ||
        matrix[oldIndex * width + newIndex + 1] >=
          matrix[(oldIndex + 1) * width + newIndex])
    ) {
      lines.push({
        newLine: newIndex + 1,
        type: "addition",
        value: newLines[newIndex],
      });
      newIndex += 1;
    } else {
      lines.push({
        oldLine: oldIndex + 1,
        type: "deletion",
        value: oldLines[oldIndex],
      });
      oldIndex += 1;
    }
  }
  return lines;
}

export function parsePatchLines(patch: string): readonly GeneratedDiffLine[] {
  let oldLine = 0;
  let newLine = 0;
  const result: GeneratedDiffLine[] = [];
  for (const value of patch.replaceAll("\r\n", "\n").split("\n")) {
    const hunk = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(value);
    if (hunk) {
      oldLine = Number(hunk[1]);
      newLine = Number(hunk[2]);
      continue;
    }
    if (value.startsWith("+++") || value.startsWith("---")) {
      continue;
    }
    if (value.startsWith("+")) {
      result.push({
        newLine: newLine++,
        type: "addition",
        value: value.slice(1),
      });
    } else if (value.startsWith("-")) {
      result.push({
        oldLine: oldLine++,
        type: "deletion",
        value: value.slice(1),
      });
    } else {
      result.push({
        newLine: newLine++,
        oldLine: oldLine++,
        type: "context",
        value: value.startsWith(" ") ? value.slice(1) : value,
      });
    }
  }
  return result;
}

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
    <pre><code>@if (lines().length) {@for (item of lines(); track $index) {<span class="ngxdocs-diff-generated-line" [attr.data-type]="item.type" [attr.data-old-line]="item.oldLine" [attr.data-new-line]="item.newLine">{{ item.type === "addition" ? "+" : item.type === "deletion" ? "-" : " " }}{{ item.value }}
</span>}} @else {<ng-content />}</code></pre>
  `,
})
export class Diff {
  readonly title = input<string>();
  readonly language = input<string>(undefined, { alias: "lang" });
  readonly before = input<string>();
  readonly after = input<string>();
  readonly patch = input<string>();
  readonly lines = computed(() => {
    if (this.patch()) {
      return parsePatchLines(this.patch() ?? "");
    }
    if (this.before() !== undefined || this.after() !== undefined) {
      return createDiffLines(this.before() ?? "", this.after() ?? "");
    }
    return [];
  });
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

export function parseYouTubeId(value: string): string | undefined {
  const candidate = value.trim();
  if (/^[\w-]{11}$/.test(candidate)) {
    return candidate;
  }
  try {
    const url = new URL(candidate);
    if (url.hostname === "youtu.be") {
      return url.pathname.split("/").filter(Boolean)[0];
    }
    if (url.hostname.endsWith("youtube.com")) {
      return (
        url.searchParams.get("v") ??
        url.pathname.match(/^\/(?:embed|shorts)\/([^/?]+)/)?.[1]
      );
    }
  } catch {
    return undefined;
  }
  return undefined;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-youtube" },
  selector: "ngxdocs-youtube",
  template: `
    @if (src(); as embedUrl) {
      <figure>
        <div class="ngxdocs-embed-frame">
          <iframe
            [src]="embedUrl"
            [title]="title()"
            loading="lazy"
            referrerpolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowfullscreen
          ></iframe>
        </div>
        @if (caption()) {
          <figcaption>{{ caption() }}</figcaption>
        }
      </figure>
    }
  `,
})
export class YouTube {
  private readonly sanitizer = inject(DomSanitizer);
  readonly id = input<string>();
  readonly url = input<string>();
  readonly start = input(0, { transform: numberAttribute });
  readonly title = input("YouTube video player");
  readonly caption = input<string>();
  readonly videoId = computed(() =>
    parseYouTubeId(this.id() ?? this.url() ?? "")
  );
  readonly src = computed(() => {
    const id = this.videoId();
    return id
      ? this.sanitizer.bypassSecurityTrustResourceUrl(
          `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?start=${this.start()}`
        )
      : null;
  });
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
