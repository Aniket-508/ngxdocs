import { Component, computed, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { NavigationEnd, Router, RouterOutlet } from "@angular/router";
import { RuntimeIntegrations } from "ngxdocs-ui";
import { Header } from "ngxdocs-ui/layouts/docs/slots/header";
import { filter, map, startWith } from "rxjs/operators";

import { SiteFooter } from "./footer";

@Component({
  imports: [RouterOutlet, Header, RuntimeIntegrations, SiteFooter],
  selector: "docs-root",
  template: `
    <ngxdocs-runtime-integrations />
    <docs-header />
    <div class="ngxdocs-app-main" [class.is-docs-route]="isDocsRoute()">
      <router-outlet />
    </div>
    <docs-site-footer />
  `,
})
export class AppComponent {
  private readonly router = inject(Router);
  private readonly pathname = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects.split("?")[0].split("#")[0]),
      startWith(this.router.url.split("?")[0].split("#")[0])
    ),
    { initialValue: this.router.url.split("?")[0].split("#")[0] }
  );

  protected readonly isDocsRoute = computed(() =>
    /^(?:\/[a-z]{2}(?:-[A-Za-z]+)?)?\/docs(?:\/|$)/.test(this.pathname())
  );
}
