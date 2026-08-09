import { Component, computed, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { NavigationEnd, Router, RouterOutlet } from "@angular/router";
import { Header } from "ngxdocs-ui/layouts/docs/slots/header";
import { Footer } from "ngxdocs-ui/layouts/docs/page/slots/footer";
import { filter, map, startWith } from "rxjs/operators";

@Component({
  selector: "docs-root",
  imports: [RouterOutlet, Header, Footer],
  template: `
    <docs-header />
    <div class="ngxdocs-app-main" [class.is-docs-route]="isDocsRoute()">
      <router-outlet />
    </div>
    @if (!isDocsRoute()) {
      <docs-footer />
    }
  `,
})
export class AppComponent {
  private readonly router = inject(Router);
  private readonly pathname = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects.split("?")[0].split("#")[0]),
      startWith(this.router.url.split("?")[0].split("#")[0]),
    ),
    { initialValue: this.router.url.split("?")[0].split("#")[0] },
  );

  protected readonly isDocsRoute = computed(() =>
    /^(?:\/[a-z]{2}(?:-[A-Za-z]+)?)?\/docs(?:\/|$)/.test(this.pathname()),
  );
}
