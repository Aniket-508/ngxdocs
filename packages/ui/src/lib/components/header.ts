import { Component, computed } from "@angular/core";
import { RouterLink, RouterLinkActive } from "@angular/router";
import { injectDocsConfig } from "ngxdocs-core";
import { LocalePicker } from "./locale-picker";
import { Search } from "./search";
import { ThemeToggle } from "./theme-toggle";

@Component({
  selector: "docs-header",
  imports: [LocalePicker, RouterLink, RouterLinkActive, Search, ThemeToggle],
  template: `
    <header
      class="sticky top-0 z-50 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] backdrop-blur-xl"
    >
      <div class="mx-auto flex h-14 max-w-[1520px] items-center gap-3 px-4 sm:px-6">
        <a
          [routerLink]="brand().homeLink ?? '/'"
          class="flex shrink-0 items-center gap-2.5 font-semibold tracking-tight text-[var(--fg)]"
        >
          <img
            [src]="brand().logoSrc"
            [alt]="brand().logoAlt ?? ''"
            width="28"
            height="28"
            class="inline-block rounded-lg"
          />
          {{ brand().name }}
          <span
            class="hidden rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--fg-muted)] sm:inline"
            >alpha</span
          >
        </a>

        @if (headerNav().length > 0) {
          <nav class="ml-4 hidden items-center gap-1 md:flex" aria-label="Main navigation">
            @for (link of headerNav(); track link.label) {
              @if (link.routerLink) {
                <a class="nav-link" [routerLink]="link.routerLink" routerLinkActive="is-active">{{
                  link.label
                }}</a>
              } @else if (link.href) {
                <a class="nav-link" [href]="link.href" target="_blank" rel="noopener">{{
                  link.label
                }}</a>
              }
            }
          </nav>
        }

        <div class="ml-auto flex min-w-0 items-center gap-1.5 text-sm">
          <docs-search />
          <docs-locale-picker />
          <docs-theme-toggle />
        </div>
      </div>
    </header>
  `,
})
export class Header {
  private readonly config = injectDocsConfig();
  protected readonly brand = computed(() => this.config.brand);
  protected readonly headerNav = computed(() => this.config.headerNav ?? []);
}
