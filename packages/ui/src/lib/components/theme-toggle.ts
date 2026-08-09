import { isPlatformBrowser } from "@angular/common";
import { Component, DestroyRef, inject, PLATFORM_ID } from "@angular/core";
import { NgIcon, provideIcons } from "@ng-icons/core";
import { lucideMoon, lucideSun } from "@ng-icons/lucide";

export type DocsTheme = "light" | "dark" | "system";

const STORAGE_KEY = "docs-theme";

type Theme = "light" | "dark";

/**
 * Theme behavior:
 *   - No saved override → follow `prefers-color-scheme` live (re-applies
 *     when the OS toggles between light and dark while the page is open).
 *   - User clicks the toggle → flips the theme and writes the chosen
 *     value to localStorage, sticking until cleared.
 *
 * Both icons are rendered; CSS hides whichever doesn't match the .dark
 * class on <html>. Consumers should set the class pre-bootstrap (e.g.
 * via an inline script in index.html) so first paint has the correct
 * theme — no Angular state or hydration switch, so no flicker.
 */
@Component({
  selector: "docs-theme-toggle",
  imports: [NgIcon],
  providers: [provideIcons({ lucideMoon, lucideSun })],
  template: `
    <button
      type="button"
      class="flex h-8 w-8 items-center justify-center rounded-full text-[var(--fg)] hover:bg-[var(--bg-subtle)]"
      aria-label="Toggle theme"
      (click)="toggle()"
    >
      <ng-icon name="lucideMoon" class="dark:hidden" size="20" aria-hidden="true" />
      <ng-icon name="lucideSun" class="hidden dark:block" size="20" aria-hidden="true" />
    </button>
  `,
})
export class ThemeToggle {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    if (!isPlatformBrowser(this.platformId)) return;
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = (e: MediaQueryListEvent) => {
      if (!localStorage.getItem(STORAGE_KEY)) {
        this.applyTheme(e.matches ? "dark" : "light");
      }
    };
    mql.addEventListener("change", onSystemChange);
    this.destroyRef.onDestroy(() => mql.removeEventListener("change", onSystemChange));
  }

  protected toggle(): void {
    const next: Theme = this.currentTheme() === "dark" ? "light" : "dark";
    this.applyTheme(next);
    localStorage.setItem(STORAGE_KEY, next);
  }

  private currentTheme(): Theme {
    return document.documentElement.classList.contains("dark") ? "dark" : "light";
  }

  private applyTheme(t: Theme): void {
    document.documentElement.classList.toggle("dark", t === "dark");
  }
}
