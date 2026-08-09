import { isPlatformBrowser } from "@angular/common";
import type { AfterViewInit, ElementRef, OnDestroy } from "@angular/core";
import {
  Component,
  PLATFORM_ID,
  effect,
  inject,
  input,
  signal,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { NavigationEnd, Router } from "@angular/router";
import { filter, map, startWith } from "rxjs/operators";

export interface Heading {
  level: number;
  text: string;
  id: string;
}

/** Extract a serializable table of contents from rendered Markdown. */

/**
 * Extract h2/h3 entries from a rendered markdown HTML string.
 * Mirrors what Toc.collectHeadings produces from the live DOM, but
 * runs synchronously on both server and client so the SSR snapshot
 * can include a populated TOC.
 */
export function extractHeadings(html: string): Heading[] {
  const re = /<h([23])\s+id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g;
  const out: Heading[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const text = stripTags(m[3]).trim();
    if (text) {
      out.push({ id: m[2], level: Number(m[1]), text });
    }
  }
  return out;
}

/**
 * Strip HTML tags repeatedly until stable so partial/nested tags left
 * behind by a single pass (e.g. `<<b>b>`) can't smuggle markup into the
 * extracted heading text.
 */
function stripTags(html: string): string {
  let prev: string;
  let out = html;
  do {
    prev = out;
    out = out.replaceAll(/<[^>]*>/g, "");
  } while (out !== prev);
  return out;
}

const HEADING_SELECTOR = "h2, h3";

@Component({
  selector: "docs-toc",
  template: `
    @if (headings().length > 0) {
      <nav class="ngxdocs-toc" aria-label="On this page">
        @if (!hideHeader()) {
          <p class="ngxdocs-toc-title">On this page</p>
        }
        <ul class="ngxdocs-toc-list">
          @for (h of headings(); track h.id) {
            <li [style.--toc-depth]="h.level - 2">
              <a
                [href]="pathname() + '#' + h.id"
                (click)="scrollTo($event, h.id)"
                class="ngxdocs-toc-link"
                [class.is-active]="active() === h.id"
                >{{ h.text }}</a
              >
            </li>
          }
        </ul>
      </nav>
    }
  `,
})
export class Toc implements AfterViewInit, OnDestroy {
  readonly articleRef = input.required<ElementRef<HTMLElement>>();
  readonly hideHeader = input(false);
  /**
   * Optional pre-computed headings (extracted from the rendered markdown
   * string by the parent). When provided, the TOC renders these
   * immediately on SSR so the right rail isn't empty before hydration.
   */
  readonly initialHeadings = input<readonly Heading[]>([]);

  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);
  private readonly router = inject(Router);

  protected readonly headings = signal<readonly Heading[]>([]);
  protected readonly active = signal<string | null>(null);
  protected readonly pathname = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map(() => this.router.url.split("?")[0].split("#")[0]),
      startWith(this.router.url.split("?")[0].split("#")[0])
    ),
    { initialValue: this.router.url.split("?")[0].split("#")[0] }
  );

  private mutationObserver?: MutationObserver;
  private intersectionObserver?: IntersectionObserver;

  constructor() {
    effect(() => {
      const initial = this.initialHeadings();
      this.headings.set(initial);
      if (initial.length > 0) {
        this.active.set(initial[0].id);
      }
    });
  }

  ngAfterViewInit(): void {
    if (!this.isBrowser) {
      return;
    }
    const el = this.articleRef().nativeElement;
    this.collectHeadings(el);
    this.watchHeadings(el);
    this.mutationObserver = new MutationObserver(() => {
      this.collectHeadings(el);
      this.watchHeadings(el);
    });
    this.mutationObserver.observe(el, { childList: true, subtree: true });
  }

  ngOnDestroy(): void {
    this.mutationObserver?.disconnect();
    this.intersectionObserver?.disconnect();
  }

  protected scrollTo(event: MouseEvent, id: string): void {
    event.preventDefault();
    const el = document.querySelector(`#${id}`);
    if (el) {
      history.replaceState(null, "", `${window.location.pathname}#${id}`);
      el.scrollIntoView({ behavior: "smooth" });
    }
  }

  private collectHeadings(article: HTMLElement): void {
    const els = [...article.querySelectorAll<HTMLElement>(HEADING_SELECTOR)];
    const list: Heading[] = els.map((h) => {
      const text = headingText(h);
      if (!h.id) {
        h.id = text
          .toLowerCase()
          .trim()
          .replaceAll(/[^\w\s-]/g, "")
          .replaceAll(/\s+/g, "-");
      }
      return {
        id: h.id,
        level: Number(h.tagName.substring(1)),
        text,
      };
    });
    this.headings.set(list);
  }

  private watchHeadings(article: HTMLElement): void {
    this.intersectionObserver?.disconnect();
    const observer = new IntersectionObserver(
      (entries) => {
        const top = entries
          .filter((e) => e.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top
          )[0];
        if (top) {
          this.active.set(top.target.id);
        }
      },
      { rootMargin: "0px 0px -60% 0px", threshold: [0, 1] }
    );
    this.intersectionObserver = observer;
    article
      .querySelectorAll<HTMLElement>(HEADING_SELECTOR)
      .forEach((h) => observer.observe(h));
  }
}

function headingText(h: HTMLElement): string {
  const clone = h.cloneNode(true) as HTMLElement;
  clone.querySelector(".heading-anchor")?.remove();
  return (clone.textContent ?? "").trim();
}
