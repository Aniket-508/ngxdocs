import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  PendingTasks,
  viewChild,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute } from "@angular/router";
import { Observable, of } from "rxjs";
import { distinctUntilChanged, map, shareReplay, switchMap } from "rxjs/operators";
import { CONTENT_LOCALE, injectContentFilesMap, MarkdownComponent } from "@analogjs/content";
import { frontmatter } from "ngxdocs-core";
import { EnhanceCode, PageActions } from "ngxdocs-ui";
import { DocFooter } from "ngxdocs-ui/layouts/docs/page/slots/footer";
import { Toc, extractHeadings } from "ngxdocs-ui/components/toc";
import { DocSeo } from "../../seo";

interface DocAttributes extends Record<string, unknown> {
  title?: string;
  description?: string;
  badge?: string;
}

interface LoadedDoc {
  filename: string;
  slug: string;
  content: string;
  attributes: DocAttributes;
}

type CompiledContent = string | { default?: string; metadata?: DocAttributes };

@Component({
  imports: [MarkdownComponent, DocFooter, EnhanceCode, PageActions, Toc],
  template: `
    <div class="ngxdocs-doc-page">
      <article #article docsEnhanceCode class="ngxdocs-doc-article">
        @if (doc(); as doc) {
          @if (hasDocument()) {
            <header class="ngxdocs-doc-header">
              @if (doc.attributes.badge) {
                <span class="ngxdocs-doc-badge">{{ doc.attributes.badge }}</span>
              }
              @if (doc.attributes.title) {
                <h1>{{ doc.attributes.title }}</h1>
              }
              @if (doc.attributes.description) {
                <p>{{ doc.attributes.description }}</p>
              }
              <div class="ngxdocs-doc-actions-row">
                <ngxdocs-page-actions
                  [markdownUrl]="markdownUrl()"
                  [editUrl]="editUrl()"
                  [pageUrl]="pageUrl()"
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
            <analog-markdown class="ngxdocs-prose" [content]="doc.content" />
            @if (slug(); as s) {
              <docs-doc-footer [slug]="s" />
            }
          } @else {
            <section class="ngxdocs-doc-missing" role="status">
              <span>404</span>
              <h1>Documentation page not found</h1>
              <p>The requested content is unavailable or has moved.</p>
              <a href="/docs/introduction">Back to introduction</a>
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
          <docs-toc [articleRef]="articleRef()" [initialHeadings]="headings()" />
        </div>
      </aside>
    </div>
  `,
})
export default class DocPage {
  private readonly route = inject(ActivatedRoute);
  private readonly locale = inject(CONTENT_LOCALE, { optional: true });
  private readonly pendingTasks = inject(PendingTasks);
  private readonly contentFiles = normalizeContentFiles(injectContentFilesMap());
  private readonly slug$ = this.route.url.pipe(
    map((segments) => segments.map((segment) => segment.path).join("/") || "introduction"),
    distinctUntilChanged(),
    shareReplay({ bufferSize: 1, refCount: true }),
  );
  private readonly doc$ = this.slug$.pipe(
    switchMap((slug) => loadContent(this.contentFiles, slug, this.locale, this.pendingTasks)),
  );
  protected readonly articleRef = viewChild.required<ElementRef<HTMLElement>>("article");
  protected readonly slug = toSignal(this.slug$, {
    initialValue:
      this.route.snapshot.url.map((segment) => segment.path).join("/") || "introduction",
  });

  protected readonly doc = toSignal(this.doc$);
  protected readonly hasDocument = computed(() => this.doc()?.content !== "No Content Found");
  protected readonly headings = computed(() => {
    const c = this.doc()?.content;
    return typeof c === "string" ? extractHeadings(c) : [];
  });
  protected readonly markdownUrl = computed(() => `/docs/${this.slug() ?? "introduction"}.md`);
  protected readonly editUrl = computed(
    () =>
      `https://github.com/tarkaworks/ngxdocs/edit/main/apps/docs/src/content/${this.slug() ?? "introduction"}.md`,
  );
  protected readonly pageUrl = computed(
    () => `https://ngxdocs.dev/docs/${this.slug() ?? "introduction"}`,
  );
  private readonly seo = inject(DocSeo);

  constructor() {
    effect(() => {
      const slug = this.slug();
      const doc = this.doc();
      if (slug && doc) {
        const contentStr = typeof doc.content === "string" ? doc.content : undefined;
        this.seo.apply(slug, doc.attributes, this.locale, contentStr);
      }
    });
  }
}

function normalizeContentFiles(
  files: Record<string, () => Promise<string>>,
): Record<string, () => Promise<CompiledContent>> {
  const normalized: Record<string, () => Promise<CompiledContent>> = {};
  for (const [key, resolver] of Object.entries(files)) {
    const normalizedKey = key.replace(/^(?:.*)\/content/, "/src/content").replace(/\/{2,}/g, "/");
    normalized[normalizedKey] = resolver as () => Promise<CompiledContent>;
  }
  return normalized;
}

function loadContent(
  files: Record<string, () => Promise<CompiledContent>>,
  slug: string,
  locale: string | null,
  pendingTasks: PendingTasks,
): Observable<LoadedDoc> {
  const base = `/src/content/${slug}`.replace(/\/{2,}/g, "/");
  const candidates = [`${base}.md`, `${base}.agx`, `${base}/index.md`, `${base}/index.agx`];
  const localized = locale
    ? candidates.map((candidate) => candidate.replace("/src/content/", `/src/content/${locale}/`))
    : [];
  const filename = [...localized, ...candidates].find((candidate) => candidate in files);
  if (!filename) return of(missingDocument(slug, `${base}.md`));

  const resolver = files[filename];
  return new Observable<LoadedDoc>((observer) => {
    const completeTask = pendingTasks.add();
    let active = true;

    resolver()
      .then((value) => {
        if (!active) return;
        observer.next(toLoadedDoc(value, slug, filename));
        observer.complete();
      })
      .catch(() => {
        if (!active) return;
        observer.next(missingDocument(slug, filename));
        observer.complete();
      })
      .finally(completeTask);

    return () => {
      active = false;
    };
  });
}

function toLoadedDoc(value: CompiledContent, slug: string, filename: string): LoadedDoc {
  if (typeof value === "string") {
    const parsed = frontmatter<DocAttributes>(value);
    return { filename, slug, attributes: parsed.attributes, content: parsed.body };
  }

  return {
    filename,
    slug,
    attributes: value.metadata ?? {},
    content: value.default ?? "No Content Found",
  };
}

function missingDocument(slug: string, filename: string): LoadedDoc {
  return { filename, slug, attributes: {}, content: "No Content Found" };
}
