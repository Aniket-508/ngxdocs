import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import type { ManualInstallationSnippet } from "@ngxdocs/shadcn";

export function snippetTitle(
  item: ManualInstallationSnippet
): string | undefined {
  switch (item.kind) {
    case "file": {
      return item.path;
    }
    case "cssVars":
    case "css": {
      return "styles.css";
    }
    case "envVars": {
      return ".env";
    }
    case "tailwind": {
      return "tailwind.config.ts";
    }
    default: {
      return undefined;
    }
  }
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-installation-snippet" },
  selector: "ngxdocs-installation-snippet",
  styles: `
    :host {
      display: block;
    }
    .docs {
      color: var(--ngxdocs-muted, var(--fg-muted));
      white-space: pre-wrap;
    }
    .tabs {
      display: grid;
      gap: 0.75rem;
    }
    figure {
      border: 1px solid var(--ngxdocs-border, var(--border));
      border-radius: 0.75rem;
      margin: 0;
      overflow: hidden;
    }
    figcaption {
      border-bottom: 1px solid var(--ngxdocs-border, var(--border));
      font-family: var(--font-mono, monospace);
      font-size: 0.75rem;
      padding: 0.45rem 0.75rem;
    }
    pre {
      margin: 0;
      overflow: auto;
      padding: 0.75rem;
    }
  `,
  template: `
    @switch (item().kind) {
      @case ("docs") {
        <p class="docs">{{ docsContent() }}</p>
      }
      @case ("dependencies") {
        <div class="tabs">
          @for (tab of commandTabs(); track tab[0]) {
            <figure>
              <figcaption>{{ tab[0] }}</figcaption>
              <pre><code>{{ tab[1] }}</code></pre>
            </figure>
          }
        </div>
      }
      @case ("devDependencies") {
        <div class="tabs">
          @for (tab of commandTabs(); track tab[0]) {
            <figure>
              <figcaption>{{ tab[0] }}</figcaption>
              <pre><code>{{ tab[1] }}</code></pre>
            </figure>
          }
        </div>
      }
      @case ("registryDependencies") {
        <div class="tabs">
          @for (tab of commandTabs(); track tab[0]) {
            <figure>
              <figcaption>{{ tab[0] }}</figcaption>
              <pre><code>{{ tab[1] }}</code></pre>
            </figure>
          }
        </div>
      }
      @default {
        <figure>
          @if (title()) {
            <figcaption>{{ title() }}</figcaption>
          }
          <pre><code>{{ code() }}</code></pre>
        </figure>
      }
    }
  `,
})
export class Snippet {
  readonly item = input.required<ManualInstallationSnippet>();
  readonly title = computed(() => snippetTitle(this.item()));
  readonly code = computed(() => {
    const item = this.item();
    return "code" in item ? item.code : "";
  });
  readonly docsContent = computed(() => {
    const item = this.item();
    return item.kind === "docs" ? item.content : "";
  });
  readonly commandTabs = computed(() => {
    const item = this.item();
    return "codeTabs" in item ? Object.entries(item.codeTabs) : [];
  });
}
