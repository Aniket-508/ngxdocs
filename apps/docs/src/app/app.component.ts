import { Component } from "@angular/core";
import { RouterOutlet } from "@angular/router";

@Component({
  selector: "docs-root",
  imports: [RouterOutlet],
  template: `
    <main class="min-h-screen">
      <router-outlet />
    </main>
  `,
})
export class AppComponent {}
