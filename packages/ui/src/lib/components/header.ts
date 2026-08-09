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
    <header class="ngxdocs-site-header">
      <div class="ngxdocs-site-header-inner">
        <a [routerLink]="brand().homeLink ?? '/'" class="ngxdocs-site-brand">
          <img
            [src]="brand().logoSrc"
            [alt]="brand().logoAlt ?? ''"
            width="28"
            height="28"
            class="ngxdocs-site-brand-logo"
          />
          <span class="ngxdocs-site-brand-name">{{ brand().name }}</span>
          <span class="ngxdocs-site-brand-badge">alpha</span>
        </a>

        @if (headerNav().length > 0) {
          <nav class="ngxdocs-site-nav" aria-label="Main navigation">
            @for (link of headerNav(); track link.label) {
              @if (link.routerLink) {
                <a
                  class="ngxdocs-site-nav-link"
                  [routerLink]="link.routerLink"
                  routerLinkActive="is-active"
                  >{{ link.label }}</a
                >
              } @else if (link.href) {
                <a
                  class="ngxdocs-site-nav-link"
                  [href]="link.href"
                  target="_blank"
                  rel="noopener"
                  >{{ link.label }}</a
                >
              }
            }
          </nav>
        }

        <div class="ngxdocs-site-actions">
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
