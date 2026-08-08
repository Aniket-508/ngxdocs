import { isPlatformBrowser } from "@angular/common";
import {
  AfterViewInit,
  Component,
  computed,
  effect,
  ElementRef,
  HostListener,
  inject,
  PLATFORM_ID,
  signal,
  viewChild,
} from "@angular/core";
import { Router } from "@angular/router";
import { injectDocsConfig, injectDocsSource } from "ngxdocs-core";
import { currentLocaleFromPath, localizeHitUrl, searchDocs } from "ngxdocs-search";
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
  selector: "docs-search",
  template: `
    @if (localConfig()) {
      <button
        type="button"
        class="search-trigger flex h-9 min-w-9 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 text-sm text-[var(--fg-muted)] hover:bg-[var(--bg-elevated)] sm:min-w-[11rem]"
        aria-label="Search documentation"
        (click)="openSearch()"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          class="size-4"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <span class="hidden sm:inline">{{ localConfig()?.placeholder ?? "Search docs…" }}</span>
        <kbd
          class="ml-auto hidden rounded border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 text-[10px] sm:inline"
          >⌘K</kbd
        >
      </button>
    } @else if (algoliaConfig()) {
      <div class="docsearch-trigger min-h-9 min-w-9 sm:min-w-[11rem]"></div>
    }

    @if (open()) {
      <div
        class="fixed inset-0 z-[100] flex items-start justify-center bg-slate-950/50 px-4 pt-[12vh] backdrop-blur-sm"
        role="presentation"
        (mousedown)="closeFromBackdrop($event)"
      >
        <section
          class="search-dialog w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] shadow-2xl"
          role="dialog"
          aria-modal="true"
          aria-label="Search documentation"
        >
          <div class="flex items-center gap-3 border-b border-[var(--border)] px-4">
            <svg
              class="size-5 shrink-0 text-[var(--fg-muted)]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              #queryInput
              class="h-14 min-w-0 flex-1 bg-transparent text-base text-[var(--fg)] outline-none placeholder:text-[var(--fg-subtle)]"
              type="search"
              autocomplete="off"
              [placeholder]="localConfig()?.placeholder ?? 'Search documentation…'"
              aria-label="Search documentation"
              [value]="query()"
              (input)="updateQuery($event)"
              (keydown)="handleSearchKeys($event)"
            />
            <kbd
              class="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] text-[var(--fg-muted)]"
              >ESC</kbd
            >
          </div>

          <div class="max-h-[min(430px,60vh)] overflow-y-auto p-2">
            <p
              class="px-3 pb-2 pt-1 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]"
            >
              {{ query().trim() ? "Results" : "Quick links" }}
            </p>
            @for (result of visibleResults(); track result.slug; let index = $index) {
              <button
                type="button"
                class="search-result w-full rounded-xl px-3 py-3 text-left"
                [attr.data-active]="activeIndex() === index"
                (mouseenter)="activeIndex.set(index)"
                (click)="navigate(result.slug)"
              >
                <span class="flex items-center justify-between gap-4">
                  <span class="truncate text-sm font-medium text-[var(--fg)]">{{
                    result.title
                  }}</span>
                  <span class="shrink-0 text-[11px] text-[var(--fg-subtle)]">Docs</span>
                </span>
                @if (result.excerpt || result.description) {
                  <span class="mt-1 line-clamp-2 block text-xs leading-5 text-[var(--fg-muted)]">{{
                    result.excerpt || result.description
                  }}</span>
                }
              </button>
            } @empty {
              <div class="px-6 py-12 text-center">
                <div
                  class="mx-auto mb-3 flex size-11 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--fg-muted)]"
                >
                  ?
                </div>
                <p class="font-medium text-[var(--fg)]">No results for “{{ query() }}”</p>
                <p class="mt-1 text-sm text-[var(--fg-muted)]">
                  Try a title, feature, or API name.
                </p>
              </div>
            }
          </div>

          <footer
            class="flex items-center gap-4 border-t border-[var(--border)] bg-[var(--bg-subtle)] px-4 py-2 text-[11px] text-[var(--fg-muted)]"
          >
            <span><kbd>↑</kbd> <kbd>↓</kbd> navigate</span>
            <span><kbd>↵</kbd> open</span>
            <span class="ml-auto">Local, zero-network search</span>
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
  private readonly queryInput = viewChild<ElementRef<HTMLInputElement>>("queryInput");
  private readonly source = injectDocsSource();

  protected readonly open = signal(false);
  protected readonly query = signal("");
  protected readonly activeIndex = signal(0);
  protected readonly localConfig = computed(() =>
    this.config.search?.type === "local" ? this.config.search : null,
  );
  protected readonly algoliaConfig = computed(() =>
    this.config.search?.type === "algolia" ? this.config.search : null,
  );
  private readonly pages = this.source.pages.map((page): LocalSearchPage => ({
    title: page.title,
    description: page.description,
    slug: page.slug,
    body: page.body,
  }));

  protected readonly results = computed(() => this.search(this.query()));
  protected readonly visibleResults = computed<ReadonlyArray<LocalSearchResult>>(() => {
    if (this.query().trim()) return this.results();
    const max = this.localConfig()?.maxResults ?? 8;
    return this.pages.slice(0, max).map((page) => ({ ...page, score: 0, excerpt: "" }));
  });

  constructor() {
    effect(() => {
      if (!this.open() || !isPlatformBrowser(this.platformId)) return;
      this.activeIndex.set(0);
      window.setTimeout(() => this.queryInput()?.nativeElement.focus());
    });
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId) || !this.algoliaConfig()) return;
    this.loadAlgolia();
  }

  @HostListener("document:keydown", ["$event"])
  protected handleGlobalKeydown(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (this.localConfig()) this.open.update((value) => !value);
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
    const length = this.visibleResults().length;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      this.activeIndex.update((index) => (index + 1) % Math.max(1, length));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      this.activeIndex.update((index) => (index - 1 + Math.max(1, length)) % Math.max(1, length));
    } else if (event.key === "Enter") {
      const result = this.visibleResults()[this.activeIndex()];
      if (result) void this.navigate(result.slug);
    }
  }

  protected closeFromBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.open.set(false);
  }

  protected async navigate(slug: string): Promise<void> {
    const prefix = this.locale() ? `/${this.locale()}` : "";
    this.open.set(false);
    this.query.set("");
    await this.router.navigateByUrl(`${prefix}/docs/${slug}`);
  }

  private search(query: string): LocalSearchResult[] {
    const max = this.localConfig()?.maxResults ?? 8;
    return searchDocs(this.source.pages, query, max).map(({ page, score, excerpt }) => ({
      title: page.title,
      description: page.description,
      slug: page.slug,
      body: page.body,
      score,
      excerpt,
    }));
  }

  private loadAlgolia(): void {
    const search = this.algoliaConfig();
    if (!search) return;
    const defaultLocale = this.config.locales?.default ?? "en";
    const indexedSet = new Set(
      this.config.locales?.indexed ?? this.config.locales?.list?.map((item) => item.code) ?? [],
    );
    indexedSet.delete(defaultLocale);
    const init = () => {
      if (typeof docsearch === "undefined") return;
      const current = currentLocaleFromPath(window.location.pathname, indexedSet, defaultLocale);
      docsearch({
        container: ".docsearch-trigger",
        appId: search.appId,
        apiKey: search.apiKey,
        indexName: search.indexName,
        searchParameters: { facetFilters: [`language:${current}`] },
        transformItems: (items: { url: string }[]) =>
          items.map((item) => ({
            ...item,
            url: localizeHitUrl(item.url, current, indexedSet, defaultLocale),
          })),
      });
    };
    if (typeof docsearch !== "undefined") return init();
    const script = document.createElement("script");
    script.src = DOCSEARCH_SCRIPT;
    script.async = true;
    script.onload = init;
    document.head.appendChild(script);
  }
}
