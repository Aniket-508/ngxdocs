import { Component, computed, input, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { NgIcon, provideIcons } from "@ng-icons/core";
import {
  lucideChevronLeft,
  lucideChevronRight,
  lucideFrown,
  lucideSmile,
} from "@ng-icons/lucide";
import {
  findSidebarIndex,
  flattenSidebar,
  injectDocsConfig,
} from "ngxdocs-core";

import { useLocaleSignal } from "../locale";
import { PageActions } from "./advanced";

@Component({
  imports: [NgIcon, PageActions, RouterLink],
  providers: [provideIcons({ lucideChevronLeft, lucideChevronRight })],
  selector: "docs-doc-top-actions",
  template: `
    <div class="ngxdocs-doc-top-actions">
      <ngxdocs-page-actions
        [page]="page()"
        [markdownUrl]="markdownUrl()"
        [editUrl]="editUrl()"
        [pageUrl]="pageUrl()"
        [mcpUrl]="mcpUrl()"
        [exportUrl]="exportUrl()"
      />
      <div class="ngxdocs-doc-top-navigation">
        @if (prev(); as page) {
          <a
            class="ngxdocs-doc-neighbor-button"
            [routerLink]="page.href"
            [attr.aria-label]="'Previous page: ' + page.label"
            [attr.title]="'Previous: ' + page.label"
          >
            <ng-icon name="lucideChevronLeft" size="16" aria-hidden="true" />
          </a>
        }
        @if (next(); as page) {
          <a
            class="ngxdocs-doc-neighbor-button"
            [routerLink]="page.href"
            [attr.aria-label]="'Next page: ' + page.label"
            [attr.title]="'Next: ' + page.label"
          >
            <ng-icon name="lucideChevronRight" size="16" aria-hidden="true" />
          </a>
        }
      </div>
    </div>
  `,
})
export class DocTopActions {
  readonly slug = input.required<string>();
  readonly page = input<string>();
  readonly markdownUrl = input<string>();
  readonly editUrl = input<string>();
  readonly pageUrl = input<string>();
  readonly mcpUrl = input<string>();
  readonly exportUrl = input<string>();

  private readonly config = injectDocsConfig();
  private readonly locale = useLocaleSignal();
  private readonly flat = computed(() =>
    flattenSidebar(this.config.sidebar, this.locale())
  );
  private readonly index = computed(() =>
    findSidebarIndex(this.flat(), this.slug())
  );

  protected readonly prev = computed(() => {
    const index = this.index();
    return index > 0 ? this.flat()[index - 1] : null;
  });
  protected readonly next = computed(() => {
    const index = this.index();
    return index >= 0 && index < this.flat().length - 1
      ? this.flat()[index + 1]
      : null;
  });
}

@Component({
  imports: [NgIcon],
  providers: [provideIcons({ lucideFrown, lucideSmile })],
  selector: "docs-doc-feedback",
  template: `
    @if (enabled()) {
      <section class="ngxdocs-doc-feedback" aria-labelledby="guide-feedback">
        @if (choice()) {
          <div>
            <strong id="guide-feedback">Thanks for your feedback.</strong>
            <p>It helps us improve the ngxdocs guides.</p>
          </div>
        } @else {
          <div>
            <strong id="guide-feedback">How is this guide?</strong>
            <p>Let us know whether this page helped you.</p>
          </div>
          <div class="ngxdocs-doc-feedback-actions">
            <button type="button" (click)="submit('helpful')">
              <ng-icon name="lucideSmile" size="17" aria-hidden="true" />
              Helpful
            </button>
            <button type="button" (click)="submit('not-helpful')">
              <ng-icon name="lucideFrown" size="17" aria-hidden="true" />
              Not really
            </button>
          </div>
        }
      </section>
    }
  `,
})
export class DocFeedback {
  readonly slug = input.required<string>();

  private readonly config = injectDocsConfig();
  protected readonly enabled = computed(
    () => this.config.feedback?.enabled ?? false
  );
  protected readonly choice = signal<"helpful" | "not-helpful" | undefined>(
    undefined
  );

  protected submit(value: "helpful" | "not-helpful"): void {
    const endpoint = this.config.feedback?.endpoint;
    if (endpoint) {
      void fetch(endpoint, {
        body: JSON.stringify({ page: this.slug(), value }),
        headers: { "content-type": "application/json" },
        method: "POST",
      });
    }
    this.choice.set(value);
  }
}

@Component({
  imports: [RouterLink],
  selector: "docs-doc-footer",
  template: `
    @if (prev() || next()) {
      <nav class="ngxdocs-pagination" aria-label="Documentation pagination">
        @if (prev(); as p) {
          <a
            [routerLink]="p.href"
            class="ngxdocs-pagination-card ngxdocs-pagination-previous"
          >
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
          <a
            [routerLink]="n.href"
            class="ngxdocs-pagination-card ngxdocs-pagination-next"
          >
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

  private readonly flat = computed(() =>
    flattenSidebar(this.config.sidebar, this.locale())
  );
  private readonly index = computed(() =>
    findSidebarIndex(this.flat(), this.slug())
  );

  protected readonly prev = computed(() => {
    const i = this.index();
    return i > 0 ? this.flat()[i - 1] : null;
  });
  protected readonly next = computed(() => {
    const i = this.index();
    return i >= 0 && i < this.flat().length - 1 ? this.flat()[i + 1] : null;
  });
}
