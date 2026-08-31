import { Component, computed } from "@angular/core";
import { RouterLink, RouterLinkActive } from "@angular/router";
import { injectDocsConfig } from "ngxdocs-core";

import { LocalePicker } from "./locale-picker";
import { Search } from "./search";
import { ThemeToggle } from "./theme-toggle";

@Component({
  imports: [LocalePicker, RouterLink, RouterLinkActive, Search, ThemeToggle],
  selector: "docs-header",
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
        </a>

        @if (visibleHeaderNav().length > 0) {
          <nav class="ngxdocs-site-nav" aria-label="Main navigation">
            @for (link of visibleHeaderNav(); track link.label) {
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
          @if (githubUrl(); as url) {
            <a
              class="ngxdocs-icon-button"
              [href]="url"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View Ngxdocs on GitHub"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                width="17"
                height="17"
                fill="currentColor"
              >
                <path
                  d="M12 .7a11.5 11.5 0 0 0-3.64 22.4c.58.1.79-.25.79-.56v-2.23c-3.22.7-3.9-1.37-3.9-1.37-.52-1.34-1.28-1.7-1.28-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.74-1.55-2.57-.3-5.27-1.29-5.27-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.16 1.18A10.98 10.98 0 0 1 12 6.11c.98 0 1.96.13 2.88.38 2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.71 5.39-5.29 5.68.42.36.79 1.07.79 2.16v3.25c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .7Z"
                />
              </svg>
            </a>
          }
        </div>
      </div>
    </header>
  `,
})
export class Header {
  private readonly config = injectDocsConfig();
  protected readonly brand = computed(() => this.config.brand);
  private readonly headerNav = computed(() => this.config.headerNav ?? []);
  protected readonly visibleHeaderNav = computed(() =>
    this.headerNav().filter((link) => link.label.toLowerCase() !== "github")
  );
  protected readonly githubUrl = computed(
    () =>
      this.headerNav().find((link) => link.label.toLowerCase() === "github")
        ?.href
  );
}
