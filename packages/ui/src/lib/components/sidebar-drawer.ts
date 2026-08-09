import { isPlatformBrowser } from "@angular/common";
import { Component, DestroyRef, effect, inject, input, PLATFORM_ID, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { NavigationEnd, Router } from "@angular/router";
import { NgIcon, provideIcons } from "@ng-icons/core";
import { lucideMenu, lucideX } from "@ng-icons/lucide";
import { filter } from "rxjs/operators";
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
  selector: "docs-sidebar-drawer",
  imports: [NgIcon, Sidebar],
  providers: [provideIcons({ lucideMenu, lucideX })],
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

    <aside id="docs-sidebar-drawer" class="ngxdocs-sidebar-rail" [attr.data-open]="open()">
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
      <docs-sidebar />
    </aside>
  `,
})
export class SidebarDrawer {
  readonly externalOpen = input(false);

  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  protected readonly open = signal(false);

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => this.open.set(false));

    if (isPlatformBrowser(this.platformId)) {
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") this.open.set(false);
      };
      document.addEventListener("keydown", onKey);

      const previousOverflow = document.body.style.overflow;
      inject(DestroyRef).onDestroy(() => {
        document.removeEventListener("keydown", onKey);
        document.body.style.overflow = previousOverflow;
      });

      effect(() => {
        document.body.style.overflow = this.open() ? "hidden" : previousOverflow;
      });
    }
  }
}
