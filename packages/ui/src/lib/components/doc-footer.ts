import { Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { findSidebarIndex, flattenSidebar, injectDocsConfig } from "ngxdocs-core";
import { useLocaleSignal } from "../locale";

@Component({
  selector: "docs-doc-footer",
  imports: [RouterLink],
  template: `
    @if (prev() || next()) {
      <nav class="ngxdocs-pagination" aria-label="Documentation pagination">
        @if (prev(); as p) {
          <a [routerLink]="p.href" class="ngxdocs-pagination-card ngxdocs-pagination-previous">
            <span class="ngxdocs-pagination-context">
              @for (parent of p.parents; track $index) {
                @if (!$first) {
                  <span aria-hidden="true">›</span>
                }
                {{ parent }}
              } @empty {
                Previous
              }
            </span>
            <span class="ngxdocs-pagination-label">← {{ p.label }}</span>
          </a>
        } @else {
          <span></span>
        }
        @if (next(); as n) {
          <a [routerLink]="n.href" class="ngxdocs-pagination-card ngxdocs-pagination-next">
            <span class="ngxdocs-pagination-context">
              @for (parent of n.parents; track $index) {
                @if (!$first) {
                  <span aria-hidden="true">›</span>
                }
                {{ parent }}
              } @empty {
                Next
              }
            </span>
            <span class="ngxdocs-pagination-label">{{ n.label }} →</span>
          </a>
        } @else {
          <span></span>
        }
      </nav>
    }
  `,
})
export class DocFooter {
  readonly slug = input.required<string>();

  private readonly config = injectDocsConfig();
  private readonly locale = useLocaleSignal();

  private readonly flat = computed(() => flattenSidebar(this.config.sidebar, this.locale()));
  private readonly index = computed(() => findSidebarIndex(this.flat(), this.slug()));

  protected readonly prev = computed(() => {
    const i = this.index();
    return i > 0 ? this.flat()[i - 1] : null;
  });
  protected readonly next = computed(() => {
    const i = this.index();
    return i >= 0 && i < this.flat().length - 1 ? this.flat()[i + 1] : null;
  });
}
