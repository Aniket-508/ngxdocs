import { isPlatformBrowser } from "@angular/common";
import type { AfterViewInit, ElementRef } from "@angular/core";
import {
  Component,
  HostListener,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from "@angular/core";
import { Router } from "@angular/router";
import { NgIcon, provideIcons } from "@ng-icons/core";
import { lucideCircleHelp, lucideSearch } from "@ng-icons/lucide";
import {
  flattenSidebar,
  injectDocsConfig,
  injectDocsSource,
} from "ngxdocs-core";
import {
  currentLocaleFromPath,
  localizeHitUrl,
  searchDocs,
} from "ngxdocs-search";

import { useLocaleSignal } from "../locale";

declare const docsearch: ((opts: Record<string, unknown>) => void) | undefined;

const DOCSEARCH_SCRIPT = "https://cdn.jsdelivr.net/npm/@docsearch/js@3";
interface LocalSearchPage {
  title: string;
  description: string;
  slug: string;
  body: string;
}

interface LocalSearchResult extends LocalSearchPage {
  score: number;
  excerpt: string;
}

@Component({
  imports: [NgIcon],
  providers: [provideIcons({ lucideCircleHelp, lucideSearch })],
  selector: "docs-search",
  template: `
    @if (localConfig()) {
      <button
        type="button"
        class="ngxdocs-search-trigger"
        aria-label="Search documentation"
        (click)="openSearch()"
      >
        <ng-icon
          name="lucideSearch"
          class="ngxdocs-search-trigger-icon"
          aria-hidden="true"
        />
        <span class="ngxdocs-search-trigger-label">{{
          localConfig()?.placeholder ?? "Search docs…"
        }}</span>
        <kbd class="ngxdocs-search-shortcut">⌘K</kbd>
      </button>
    } @else if (algoliaConfig()) {
      <div class="docsearch-trigger ngxdocs-search-trigger"></div>
    }

    @if (open()) {
      <div
        class="ngxdocs-search-backdrop"
        role="presentation"
        (mousedown)="closeFromBackdrop($event)"
      >
        <section
          class="ngxdocs-search-dialog"
          role="dialog"
          aria-modal="true"
          aria-label="Search documentation"
        >
          <div class="ngxdocs-search-field-row">
            <ng-icon
              name="lucideSearch"
              class="ngxdocs-search-field-icon"
              aria-hidden="true"
            />
            <input
              #queryInput
              class="ngxdocs-search-input"
              type="search"
              autocomplete="off"
              [placeholder]="
                localConfig()?.placeholder ?? 'Search documentation…'
              "
              aria-label="Search documentation"
              [value]="query()"
              (input)="updateQuery($event)"
              (keydown)="handleSearchKeys($event)"
            />
            <kbd class="ngxdocs-search-escape">ESC</kbd>
          </div>

          <div class="ngxdocs-search-results">
            <p class="ngxdocs-search-results-label">
              {{ query().trim() ? "Results" : "Quick links" }}
            </p>
            @for (
              result of visibleResults();
              track result.slug;
              let index = $index
            ) {
              <button
                type="button"
                class="ngxdocs-search-result"
                [attr.data-active]="activeIndex() === index"
                (mouseenter)="activeIndex.set(index)"
                (click)="navigate(result.slug)"
              >
                <span class="ngxdocs-search-result-heading">
                  <span class="ngxdocs-search-result-title">{{
                    result.title
                  }}</span>
                  <span class="ngxdocs-search-result-kind">Docs</span>
                </span>
                @if (result.excerpt || result.description) {
                  <span class="ngxdocs-search-result-description">{{
                    result.excerpt || result.description
                  }}</span>
                }
              </button>
            } @empty {
              <div class="ngxdocs-search-empty">
                <div class="ngxdocs-search-empty-icon">
                  <ng-icon
                    name="lucideCircleHelp"
                    size="20"
                    aria-hidden="true"
                  />
                </div>
                <p>
                  <strong>No results for “{{ query() }}”</strong>
                </p>
                <p>Try a title, feature, or API name.</p>
              </div>
            }
          </div>

          <footer class="ngxdocs-search-footer">
            <span><kbd>↑</kbd> <kbd>↓</kbd> navigate</span>
            <span><kbd>↵</kbd> open</span>
            <span class="ngxdocs-search-footer-note"
              >Local, zero-network search</span
            >
          </footer>
        </section>
      </div>
    }
  `,
})
export class Search implements AfterViewInit {
  protected readonly config = injectDocsConfig();
  private readonly router = inject(Router);
  private readonly locale = useLocaleSignal();
  private readonly platformId = inject(PLATFORM_ID);
  private readonly queryInput =
    viewChild<ElementRef<HTMLInputElement>>("queryInput");
  private readonly source = injectDocsSource();

  protected readonly open = signal(false);
  protected readonly query = signal("");
  protected readonly activeIndex = signal(0);
  protected readonly localConfig = computed(() =>
    this.config.search?.type === "local" ? this.config.search : null
  );
  protected readonly algoliaConfig = computed(() =>
    this.config.search?.type === "algolia" ? this.config.search : null
  );
  private readonly pages = flattenSidebar(this.config.sidebar, null).flatMap(
    (entry): LocalSearchPage[] => {
      const sourceSlug = entry.id || "quick-start";
      const page = this.source.pages.find(
        (candidate) => candidate.slug === sourceSlug
      );
      if (!page) {
        return [];
      }
      return [
        {
          body: page.body,
          description: page.description,
          slug: entry.id,
          title: page.title,
        },
      ];
    }
  );

  protected readonly results = computed(() => this.search(this.query()));
  protected readonly visibleResults = computed<readonly LocalSearchResult[]>(
    () => {
      if (this.query().trim()) {
        return this.results();
      }
      const max = this.localConfig()?.maxResults ?? 8;
      return this.pages
        .slice(0, max)
        .map((page) => ({ ...page, excerpt: "", score: 0 }));
    }
  );

  constructor() {
    effect(() => {
      if (!this.open() || !isPlatformBrowser(this.platformId)) {
        return;
      }
      this.activeIndex.set(0);
      window.setTimeout(() => this.queryInput()?.nativeElement.focus(), 0);
    });
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId) || !this.algoliaConfig()) {
      return;
    }
    this.loadAlgolia();
  }

  @HostListener("document:keydown", ["$event"])
  protected handleGlobalKeydown(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (this.localConfig()) {
        this.open.update((value) => !value);
      }
    } else if (event.key === "Escape" && this.open()) {
      event.preventDefault();
      this.open.set(false);
    }
  }

  protected openSearch(): void {
    this.open.set(true);
  }

  protected updateQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.activeIndex.set(0);
  }

  protected handleSearchKeys(event: KeyboardEvent): void {
    const { length } = this.visibleResults();
    if (event.key === "ArrowDown") {
      event.preventDefault();
      this.activeIndex.update((index) => (index + 1) % Math.max(1, length));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      this.activeIndex.update(
        (index) => (index - 1 + Math.max(1, length)) % Math.max(1, length)
      );
    } else if (event.key === "Enter") {
      const result = this.visibleResults()[this.activeIndex()];
      if (result) {
        void this.navigate(result.slug);
      }
    }
  }

  protected closeFromBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.open.set(false);
    }
  }

  protected async navigate(slug: string): Promise<void> {
    const prefix = this.locale() ? `/${this.locale()}` : "";
    this.open.set(false);
    this.query.set("");
    await this.router.navigateByUrl(`${prefix}/docs/${slug}`);
  }

  private search(query: string): LocalSearchResult[] {
    const max = this.localConfig()?.maxResults ?? 8;
    return searchDocs(this.source.pages, query, max).map(
      ({ page, score, excerpt }) => ({
        body: page.body,
        description: page.description,
        excerpt,
        score,
        slug: page.slug,
        title: page.title,
      })
    );
  }

  private loadAlgolia(): void {
    const search = this.algoliaConfig();
    if (!search) {
      return;
    }
    const defaultLocale = this.config.locales?.default ?? "en";
    const indexedSet = new Set(
      this.config.locales?.indexed ??
        this.config.locales?.list?.map((item) => item.code) ??
        []
    );
    indexedSet.delete(defaultLocale);
    const init = () => {
      if (docsearch === undefined) {
        return;
      }
      const current = currentLocaleFromPath(
        window.location.pathname,
        indexedSet,
        defaultLocale
      );
      docsearch({
        apiKey: search.apiKey,
        appId: search.appId,
        container: ".docsearch-trigger",
        indexName: search.indexName,
        searchParameters: { facetFilters: [`language:${current}`] },
        transformItems: (items: { url: string }[]) =>
          items.map((item) => ({
            ...item,
            url: localizeHitUrl(item.url, current, indexedSet, defaultLocale),
          })),
      });
    };
    if (docsearch !== undefined) {
      return init();
    }
    const script = document.createElement("script");
    script.src = DOCSEARCH_SCRIPT;
    script.async = true;
    script.onload = init;
    document.head.append(script);
  }
}
