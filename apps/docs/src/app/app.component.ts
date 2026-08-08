import { Component } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { Header } from "ngxdocs-ui/layouts/docs/slots/header";
import { Footer } from "ngxdocs-ui/layouts/docs/page/slots/footer";

@Component({
  selector: "docs-root",
  imports: [RouterOutlet, Header, Footer],
  template: `
    <docs-header />
    <main class="min-h-screen">
      <router-outlet />
    </main>
    <docs-footer />
  `,
})
export class AppComponent {}
