import { Component, computed } from "@angular/core";
import { RouterLink } from "@angular/router";
import { injectDocsConfig } from "ngxdocs-core";

import { useLocaleSignal } from "../locale";

@Component({
  imports: [RouterLink],
  selector: "docs-footer",
  template: `
    <footer class="ngxdocs-site-footer">
      @if (brand() || columns().length > 0) {
        <div class="ngxdocs-site-footer-grid" [attr.data-has-brand]="!!brand()">
          @if (brand(); as b) {
            <div class="ngxdocs-site-footer-brand">
              @if (b.logoSrc) {
                <img [src]="b.logoSrc" [alt]="b.logoAlt ?? ''" />
              }
              @if (b.copyright) {
                <span>{{ b.copyright }}</span>
              }
              @if (b.tagline) {
                <span>{{ b.tagline }}</span>
              }
            </div>
          }
          @for (col of columns(); track col.title) {
            <div class="ngxdocs-site-footer-column">
              <h3>{{ col.title }}</h3>
              <ul>
                @for (item of col.items; track item.label) {
                  <li>
                    @if (item.routerLink) {
                      <a [routerLink]="localizedLink(item.routerLink)">{{
                        item.label
                      }}</a>
                    } @else if (item.href) {
                      <a [href]="item.href" target="_blank" rel="noopener">{{
                        item.label
                      }}</a>
                    }
                  </li>
                }
              </ul>
            </div>
          }
        </div>
      }
      @if (legalLine()) {
        <p class="ngxdocs-site-footer-legal">
          {{ legalLine() }}
        </p>
      }
    </footer>
  `,
})
export class Footer {
  private readonly config = injectDocsConfig();
  private readonly locale = useLocaleSignal();
  protected readonly brand = computed(() => this.config.footer?.brand);
  protected readonly columns = computed(
    () => this.config.footer?.columns ?? []
  );
  protected readonly legalLine = computed(() => this.config.footer?.legalLine);

  /** Prefix internal routes with the active locale so non-default readers
   * stay in their language instead of jumping to the English route. */
  protected localizedLink(link: string): string {
    const loc = this.locale();
    return loc && link.startsWith("/") ? `/${loc}${link}` : link;
  }
}
