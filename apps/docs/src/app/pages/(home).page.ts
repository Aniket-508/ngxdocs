import { Component } from "@angular/core";
import { RouterLink } from "@angular/router";

@Component({
  selector: "docs-home",
  imports: [RouterLink],
  template: `
    <div class="max-w-4xl mx-auto px-6 py-16">
      <h1 class="text-5xl font-bold mb-6">Documentation</h1>
      <p class="text-xl text-[var(--fg-muted)] mb-8">Built with Analog and Angular.</p>
      <a
        routerLink="/docs/introduction"
        class="inline-block bg-[var(--brand)] text-[var(--brand-fg)] px-6 py-3 rounded-lg font-semibold hover:bg-[var(--brand-hover)] transition-colors"
      >
        Get Started
      </a>
    </div>
  `,
})
export default class HomePage {}
