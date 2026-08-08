import { Component, DestroyRef, inject, input } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { NavigationEnd, Router, RouterOutlet } from "@angular/router";
import { filter } from "rxjs/operators";
import { SidebarDrawer } from "./components/sidebar-drawer";

/**
 * Shared shell for the localized and non-localized docs layout pages:
 * the responsive sidebar drawer next to the routed article outlet.
 */
@Component({
  selector: "docs-layout-shell",
  imports: [RouterOutlet, SidebarDrawer],
  template: `
    <div
      class="ngxdocs-layout mx-auto flex max-w-[96rem] gap-10 px-6 py-8 lg:flex-row flex-col"
      [attr.data-layout]="variant()"
    >
      <docs-sidebar-drawer />
      <article class="flex-1 min-w-0">
        <router-outlet />
      </article>
    </div>
  `,
})
export class DocsLayoutShell {
  readonly variant = input<"docs" | "flux" | "glass" | "notebook">("docs");
}

@Component({
  selector: "ngxdocs-page-shell",
  template: `
    <div class="ngxdocs-page-shell">
      <div class="ngxdocs-page-breadcrumb"><ng-content select="[breadcrumb]" /></div>
      <header class="ngxdocs-page-header"><ng-content select="[header]" /></header>
      <main class="ngxdocs-page-content"><ng-content /></main>
      <aside class="ngxdocs-page-toc"><ng-content select="[toc]" /></aside>
      <footer class="ngxdocs-page-footer"><ng-content select="[footer]" /></footer>
    </div>
  `,
})
export class DocsPageShell {}

@Component({
  selector: "ngxdocs-home-shell",
  template: `
    <div class="ngxdocs-home-shell">
      <header><ng-content select="[header]" /></header>
      <main><ng-content /></main>
      <footer><ng-content select="[footer]" /></footer>
    </div>
  `,
})
export class HomeLayoutShell {}

@Component({
  selector: "ngxdocs-not-found",
  template: `<main class="ngxdocs-not-found">
    <p>404</p>
    <h1>{{ title() }}</h1>
    <p>{{ description() }}</p>
    <a [href]="homeHref()">Back to Home</a>
  </main>`,
})
export class NotFoundPage {
  readonly title = input("Page Not Found");
  readonly description = input("The page you are looking for is unavailable.");
  readonly homeHref = input("/");
}

/**
 * Redirects the docs root (e.g. `/docs` or `/<locale>/docs`) to its
 * introduction page so inbound links don't render an empty article.
 * `getBase` returns the current locale-aware base path (or null when it
 * shouldn't redirect). Runs on mount and every subsequent navigation.
 */
export function redirectDocsRoot(getBase: () => string | null): void {
  const router = inject(Router);
  const redirect = () => {
    const base = getBase();
    const url = router.url.split("?")[0].replace(/\/$/, "");
    if (base && url === base) {
      router.navigate([`${base}/introduction`], { replaceUrl: true });
    }
  };
  redirect();
  router.events
    .pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      takeUntilDestroyed(inject(DestroyRef)),
    )
    .subscribe(() => redirect());
}
