import { isPlatformBrowser } from "@angular/common";
import {
  Component,
  DestroyRef,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  input,
  signal,
} from "@angular/core";
import { takeUntilDestroyed, toSignal } from "@angular/core/rxjs-interop";
import { NavigationEnd, Router, RouterLink } from "@angular/router";
import { NgIcon, provideIcons } from "@ng-icons/core";
import {
  lucideBookOpen,
  lucideBoxes,
  lucideBraces,
  lucideChevronDown,
  lucideLayers,
  lucideMenu,
  lucideTerminal,
  lucideWebhook,
  lucideX,
} from "@ng-icons/lucide";
import { injectDocsConfig } from "ngxdocs-core";
import type { SidebarCategory, SidebarNode } from "ngxdocs-core";
import { filter, map, startWith } from "rxjs/operators";

import { useLocaleSignal } from "../locale";
import { Sidebar } from "./sidebar";

/** Responsive mobile drawer and desktop sidebar rail. */

/**
 * Wraps the navigation Sidebar with a responsive drawer:
 *   - lg and up: rendered inline as a sticky left rail.
 *   - below lg: hidden by default; a hamburger button opens it as a
 *     slide-in overlay. Closes on route change, on backdrop click, or
 *     on Escape.
 */
@Component({
  imports: [NgIcon, RouterLink, Sidebar],
  providers: [
    provideIcons({
      lucideBookOpen,
      lucideBoxes,
      lucideBraces,
      lucideChevronDown,
      lucideLayers,
      lucideMenu,
      lucideTerminal,
      lucideWebhook,
      lucideX,
    }),
  ],
  selector: "docs-sidebar-drawer",
  template: `
    <div class="ngxdocs-mobile-docs-bar">
      <button
        type="button"
        class="ngxdocs-mobile-menu-button"
        [attr.aria-expanded]="open()"
        aria-controls="docs-sidebar-drawer"
        aria-label="Open documentation menu"
        (click)="open.set(true)"
      >
        <ng-icon name="lucideMenu" size="17" aria-hidden="true" />
        <span>Menu</span>
      </button>
      <span class="ngxdocs-mobile-docs-label">Documentation</span>
    </div>

    <div
      class="ngxdocs-sidebar-backdrop"
      [attr.data-open]="open()"
      (click)="open.set(false)"
      aria-hidden="true"
    ></div>

    <aside
      id="docs-sidebar-drawer"
      class="ngxdocs-sidebar-rail"
      [attr.data-open]="open()"
    >
      <div class="ngxdocs-sidebar-drawer-header">
        <strong>Documentation</strong>
        <button
          type="button"
          class="ngxdocs-sidebar-close"
          aria-label="Close documentation menu"
          (click)="open.set(false)"
        >
          <ng-icon name="lucideX" size="18" aria-hidden="true" />
        </button>
      </div>

      @if (activeSection(); as section) {
        <div class="ngxdocs-sidebar-root-toggle">
          <button
            type="button"
            class="ngxdocs-sidebar-root-trigger"
            [attr.aria-label]="
              'Switch documentation section. Current: ' + section.label
            "
            [attr.aria-expanded]="sectionMenuOpen()"
            aria-haspopup="menu"
            (click)="toggleSectionMenu()"
          >
            <span class="ngxdocs-sidebar-root-icon">
              <ng-icon
                [name]="iconFor(section.label)"
                size="17"
                aria-hidden="true"
              />
            </span>
            <span class="ngxdocs-sidebar-root-copy">
              <strong>{{ section.label }}</strong>
              <small>{{ descriptionFor(section.label) }}</small>
            </span>
            <ng-icon name="lucideChevronDown" size="15" aria-hidden="true" />
          </button>

          @if (sectionMenuOpen()) {
            <div role="menu" class="ngxdocs-sidebar-root-menu">
              @for (item of sections(); track item.label) {
                <a
                  role="menuitem"
                  class="ngxdocs-sidebar-root-option"
                  [class.is-active]="item.label === section.label"
                  [routerLink]="sectionHref(item)"
                  (click)="sectionMenuOpen.set(false)"
                >
                  <span class="ngxdocs-sidebar-root-icon">
                    <ng-icon
                      [name]="iconFor(item.label)"
                      size="17"
                      aria-hidden="true"
                    />
                  </span>
                  <span class="ngxdocs-sidebar-root-copy">
                    <strong>{{ item.label }}</strong>
                    <small>{{ descriptionFor(item.label) }}</small>
                  </span>
                </a>
              }
            </div>
          }
        </div>

        <docs-sidebar [nodes]="section.items" [depth]="0" />
      }
    </aside>
  `,
})
export class SidebarDrawer {
  readonly externalOpen = input(false);

  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly config = injectDocsConfig();
  private readonly locale = useLocaleSignal();

  protected readonly open = signal(false);
  protected readonly sectionMenuOpen = signal(false);
  protected readonly sections = computed<readonly SidebarCategory[]>(() =>
    (this.config.sidebar ?? []).filter(
      (node): node is SidebarCategory => node.kind === "category"
    )
  );
  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
      startWith(this.router.url)
    ),
    { initialValue: this.router.url }
  );
  protected readonly activeSection = computed(
    () =>
      this.sections().find((section) =>
        this.containsUrl(section.items, this.currentUrl())
      ) ?? this.sections()[0]
  );

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef))
      )
      .subscribe(() => {
        this.open.set(false);
        this.sectionMenuOpen.set(false);
      });

    if (isPlatformBrowser(this.platformId)) {
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          this.open.set(false);
          this.sectionMenuOpen.set(false);
        }
      };
      const onDocumentClick = (event: MouseEvent) => {
        const { target } = event;
        if (
          target instanceof Element &&
          !target.closest(".ngxdocs-sidebar-root-toggle")
        ) {
          this.sectionMenuOpen.set(false);
        }
      };
      document.addEventListener("keydown", onKey);
      document.addEventListener("click", onDocumentClick);

      const previousOverflow = document.body.style.overflow;
      inject(DestroyRef).onDestroy(() => {
        document.removeEventListener("keydown", onKey);
        document.removeEventListener("click", onDocumentClick);
        document.body.style.overflow = previousOverflow;
      });

      effect(() => {
        document.body.style.overflow = this.open()
          ? "hidden"
          : previousOverflow;
      });
    }
  }

  protected descriptionFor(label: string): string {
    const section = this.sections().find((item) => item.label === label);
    if (section?.description) {
      return section.description;
    }
    const descriptions: Record<string, string> = {
      "API Packages": "OpenAPI, GraphQL, and AsyncAPI",
      CLI: "Project and authoring tools",
      Framework: "Get started with Ngxdocs",
      "Headless Core": "Content and navigation primitives",
      MDX: "Markdown authoring toolchain",
      UI: "Angular components and layouts",
    };
    return descriptions[label] ?? "Documentation";
  }

  protected iconFor(label: string): string {
    const section = this.sections().find((item) => item.label === label);
    const icons: Record<string, string> = {
      "API Packages": "webhook",
      CLI: "terminal",
      Framework: "book-open",
      "Headless Core": "layers",
      MDX: "braces",
      UI: "boxes",
    };
    const icon = section?.icon ?? icons[label] ?? "book-open";
    return `lucide${icon
      .split(/[-_ ]+/)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join("")}`;
  }

  protected sectionHref(section: SidebarCategory): string {
    const firstId = this.firstDocId(section.items) ?? "";
    const prefix = this.locale() ? `/${this.locale()}` : "";
    return `${prefix}/docs${firstId ? `/${firstId}` : ""}`;
  }

  protected toggleSectionMenu(): void {
    this.sectionMenuOpen.update((value) => !value);
  }

  private containsUrl(nodes: readonly SidebarNode[], url: string): boolean {
    const path = url.split("?")[0].split("#")[0].replace(/\/$/, "") || "/";
    for (const node of nodes) {
      if (node.kind === "doc") {
        const prefix = this.locale() ? `/${this.locale()}` : "";
        const href = `${prefix}/docs${node.id ? `/${node.id}` : ""}`;
        if (path === href) {
          return true;
        }
      } else if (
        node.kind === "category" &&
        this.containsUrl(node.items, url)
      ) {
        return true;
      }
    }
    return false;
  }

  private firstDocId(nodes: readonly SidebarNode[]): string | undefined {
    for (const node of nodes) {
      if (node.kind === "doc") {
        return node.id;
      }
      if (node.kind === "category") {
        const id = this.firstDocId(node.items);
        if (id !== undefined) {
          return id;
        }
      }
    }
    return;
  }
}
