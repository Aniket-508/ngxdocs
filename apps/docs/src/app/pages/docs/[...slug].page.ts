import { CONTENT_LOCALE, MarkdownComponent } from "@analogjs/content";
import type { ElementRef } from "@angular/core";
import {
  Component,
  PendingTasks,
  RESPONSE_INIT,
  computed,
  effect,
  inject,
  viewChild,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { NavigationEnd, Router } from "@angular/router";
import { Marked } from "marked";
import { gfmHeadingId } from "marked-gfm-heading-id";
import {
  frontmatter,
  injectDocsConfig,
  resolveDocsFrontmatter,
} from "ngxdocs-core";
import type { DocsFrontmatterConfig, DocsSeoFrontmatter } from "ngxdocs-core";
import { DocFeedback, DocTopActions, EnhanceCode } from "ngxdocs-ui";
import { Toc, extractHeadings } from "ngxdocs-ui/components/toc";
import { DocFooter } from "ngxdocs-ui/layouts/docs/page/slots/footer";
import { Observable, of } from "rxjs";
import {
  distinctUntilChanged,
  filter,
  map,
  shareReplay,
  startWith,
  switchMap,
} from "rxjs/operators";

import { DocSeo } from "../../seo";

interface DocAttributes extends Record<string, unknown>, DocsSeoFrontmatter {
  badge?: string;
}

interface LoadedDoc {
  filename: string;
  slug: string;
  content: string;
  attributes: DocAttributes;
}

type CompiledContent = string | { default?: string; metadata?: DocAttributes };

const markdownParser = new Marked(gfmHeadingId());

const CONTENT_FILES = import.meta.glob<string>("/src/content/**/*.{md,agx}", {
  import: "default",
  query: "?raw",
});

@Component({
  imports: [
    MarkdownComponent,
    DocFeedback,
    DocFooter,
    DocTopActions,
    EnhanceCode,
    Toc,
  ],
  template: `
    <div class="ngxdocs-doc-page">
      <article #article docsEnhanceCode class="ngxdocs-doc-article">
        @if (doc(); as doc) {
          @if (hasDocument()) {
            <header class="ngxdocs-doc-header">
              <div class="ngxdocs-doc-title-row">
                <div class="ngxdocs-doc-title-copy">
                  @if (doc.attributes.badge) {
                    <span class="ngxdocs-doc-badge">{{
                      doc.attributes.badge
                    }}</span>
                  }
                  @if (doc.attributes.title) {
                    <h1>{{ doc.attributes.title }}</h1>
                  }
                  @if (doc.attributes.description) {
                    <p>{{ doc.attributes.description }}</p>
                  }
                </div>
                <docs-doc-top-actions
                  [slug]="slug()"
                  [markdownUrl]="markdownUrl()"
                  [editUrl]="editUrl()"
                  [pageUrl]="pageUrl()"
                  [mcpUrl]="mcpUrl()"
                  exportUrl="/llms-full.txt"
                />
              </div>
            </header>
            <details class="ngxdocs-mobile-toc">
              <summary>
                <span>On this page</span>
                <span aria-hidden="true">⌄</span>
              </summary>
              <div class="ngxdocs-mobile-toc-content">
                <docs-toc
                  [articleRef]="articleRef()"
                  [initialHeadings]="headings()"
                  [hideHeader]="true"
                />
              </div>
            </details>
            <analog-markdown
              class="ngxdocs-prose prose"
              [content]="doc.content"
            />
            <p class="ngxdocs-doc-last-updated">
              Last updated on
              <time [attr.datetime]="lastUpdatedIso()">{{
                lastUpdatedLabel()
              }}</time>
            </p>
            <docs-doc-feedback [slug]="slug()" />
            <docs-doc-footer [slug]="slug()" />
          } @else {
            <section class="ngxdocs-doc-missing" role="status">
              <span>404</span>
              <h1>Documentation page not found</h1>
              <p>The requested content is unavailable or has moved.</p>
              <a href="/docs">Back to quick start</a>
            </section>
          }
        } @else {
          <div class="ngxdocs-doc-skeleton" aria-label="Loading documentation">
            <span></span><span></span><span></span><span></span>
          </div>
        }
      </article>
      <aside class="ngxdocs-doc-toc-rail">
        <div class="ngxdocs-doc-toc-sticky">
          <docs-toc
            [articleRef]="articleRef()"
            [initialHeadings]="headings()"
          />
        </div>
      </aside>
    </div>
  `,
})
export default class DocPage {
  private readonly router = inject(Router);
  private readonly locale = inject(CONTENT_LOCALE, { optional: true });
  private readonly pendingTasks = inject(PendingTasks);
  private readonly config = injectDocsConfig();
  private readonly responseInit = inject(RESPONSE_INIT, { optional: true });
  private readonly contentFiles = normalizeContentFiles(CONTENT_FILES);
  private readonly slug$ = this.router.events.pipe(
    filter((event): event is NavigationEnd => event instanceof NavigationEnd),
    startWith(null),
    map(() => docsSlugFromUrl(this.router.url)),
    distinctUntilChanged(),
    shareReplay({ bufferSize: 1, refCount: true })
  );
  private readonly doc$ = this.slug$.pipe(
    switchMap((slug) =>
      loadContent(
        this.contentFiles,
        slug,
        this.locale,
        this.pendingTasks,
        this.config.frontmatter
      )
    )
  );
  protected readonly articleRef =
    viewChild.required<ElementRef<HTMLElement>>("article");
  protected readonly slug = toSignal(this.slug$, {
    initialValue: docsSlugFromUrl(this.router.url),
  });

  protected readonly doc = toSignal(this.doc$);
  protected readonly hasDocument = computed(
    () => this.doc()?.content !== "No Content Found"
  );
  protected readonly headings = computed(() => {
    const c = this.doc()?.content;
    return typeof c === "string" ? extractHeadings(c) : [];
  });
  protected readonly markdownUrl = computed(() =>
    this.slug() ? `/docs/${this.slug()}.md` : "/docs/quick-start.md"
  );
  protected readonly editUrl = computed(
    () =>
      `https://github.com/tarkaworks/ngxdocs/edit/main/apps/docs/src/content/${this.slug() || "quick-start"}.md`
  );
  protected readonly pageUrl = computed(
    () => `https://ngxdocs.dev/docs${this.slug() ? `/${this.slug()}` : ""}`
  );
  protected readonly mcpUrl = computed(() => this.config.ai?.mcpUrl);
  protected readonly lastUpdatedIso = computed(
    () => this.doc()?.attributes.lastUpdated ?? "2026-08-09"
  );
  protected readonly lastUpdatedLabel = computed(() => {
    const date = new Date(`${this.lastUpdatedIso()}T00:00:00Z`);
    return new Intl.DateTimeFormat("en", {
      dateStyle: "long",
      timeZone: "UTC",
    }).format(date);
  });
  private readonly seo = inject(DocSeo);

  constructor() {
    effect(() => {
      const slug = this.slug();
      const doc = this.doc();
      if (doc) {
        const contentStr =
          typeof doc.content === "string" ? doc.content : undefined;
        const found = doc.content !== "No Content Found";
        if (!found && this.responseInit) {
          this.responseInit.status = 404;
        }
        this.seo.apply(
          slug ?? "",
          {
            ...doc.attributes,
            lastUpdated: doc.attributes.lastUpdated ?? this.lastUpdatedIso(),
            ...(found
              ? {}
              : {
                  description:
                    "The requested documentation page is unavailable or has moved.",
                  noindex: true,
                  title: "Documentation page not found",
                }),
          },
          this.locale,
          contentStr
        );
      }
    });
  }
}

function docsSlugFromUrl(url: string): string {
  const segments = url.split(/[?#]/, 1)[0].split("/").filter(Boolean);
  const docsIndex = segments.indexOf("docs");
  return docsIndex === -1 ? "" : segments.slice(docsIndex + 1).join("/");
}

function normalizeContentFiles(
  files: Record<string, () => Promise<string>>
): Record<string, () => Promise<CompiledContent>> {
  const normalized: Record<string, () => Promise<CompiledContent>> = {};
  for (const [key, resolver] of Object.entries(files)) {
    const normalizedKey = key
      .replace(/^(?:.*)\/content/, "/src/content")
      .replaceAll(/\/{2,}/g, "/");
    normalized[normalizedKey] = resolver as () => Promise<CompiledContent>;
  }
  return normalized;
}

function loadContent(
  files: Record<string, () => Promise<CompiledContent>>,
  slug: string,
  locale: string | null,
  pendingTasks: PendingTasks,
  frontmatterConfig?: DocsFrontmatterConfig
): Observable<LoadedDoc> {
  const resolvedSlug = slug || "quick-start";
  const base = `/src/content/${resolvedSlug}`.replaceAll(/\/{2,}/g, "/");
  const candidates = [
    `${base}.md`,
    `${base}.agx`,
    `${base}/index.md`,
    `${base}/index.agx`,
  ];
  const localized = locale
    ? candidates.map((candidate) =>
        candidate.replace("/src/content/", `/src/content/${locale}/`)
      )
    : [];
  const filename = [...localized, ...candidates].find(
    (candidate) => candidate in files
  );
  if (!filename) {
    return of(missingDocument(slug, `${base}.md`));
  }

  const resolver = files[filename];
  return new Observable<LoadedDoc>((observer) => {
    const completeTask = pendingTasks.add();
    let active = true;

    resolver()
      .then((value) => toLoadedDoc(value, slug, filename, frontmatterConfig))
      .then((doc) => {
        if (!active) {
          return;
        }
        observer.next(doc);
        observer.complete();
      })
      .catch(() => {
        if (!active) {
          return;
        }
        observer.next(missingDocument(slug, filename));
        observer.complete();
      })
      .finally(completeTask);

    return () => {
      active = false;
    };
  });
}

async function toLoadedDoc(
  value: CompiledContent,
  slug: string,
  filename: string,
  frontmatterConfig?: DocsFrontmatterConfig
): Promise<LoadedDoc> {
  if (typeof value === "string") {
    const parsed = frontmatter<DocAttributes>(value);
    const rendered = await markdownParser.parse(parsed.body);
    return {
      attributes: resolveDocsFrontmatter<DocAttributes>(
        parsed.attributes,
        frontmatterConfig
      ),
      content: rendered,
      filename,
      slug,
    };
  }

  return {
    attributes: resolveDocsFrontmatter<DocAttributes>(
      value.metadata ?? {},
      frontmatterConfig
    ),
    content: value.default ?? "No Content Found",
    filename,
    slug,
  };
}

function missingDocument(slug: string, filename: string): LoadedDoc {
  return { attributes: {}, content: "No Content Found", filename, slug };
}
