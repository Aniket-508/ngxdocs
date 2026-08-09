import { afterNextRender, ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { Router } from "@angular/router";

@Component({
  selector: "docs-index-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="ngxdocs-doc-missing" role="status">
      <span>Documentation</span>
      <h1>Opening the introduction</h1>
      <p>Start with an overview of ngxdocs and the ideas behind the framework.</p>
      <a href="/docs/introduction">Continue to the introduction</a>
    </section>
  `,
})
export default class DocsIndexPage {
  private readonly router = inject(Router);

  constructor() {
    afterNextRender(() => {
      void this.router.navigateByUrl("/docs/introduction", { replaceUrl: true });
    });
  }
}
