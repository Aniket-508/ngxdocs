import { isPlatformBrowser } from "@angular/common";
import {
  Component,
  DestroyRef,
  Injectable,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from "@angular/core";
import { NgIcon, provideIcons } from "@ng-icons/core";
import { lucideMoon, lucideSun } from "@ng-icons/lucide";
import { BrnButton } from "@spartan-ng/brain/button";

export type DocsTheme = "light" | "dark" | "system";

const STORAGE_KEY = "docs-theme";

type Theme = "light" | "dark";

@Injectable({ providedIn: "root" })
export class ThemeService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly preferenceState = signal<DocsTheme>("system");
  private readonly resolvedState = signal<Theme>("light");
  private mediaQuery?: MediaQueryList;

  readonly preference = this.preferenceState.asReadonly();
  readonly resolvedTheme = this.resolvedState.asReadonly();
  readonly isDark = computed(() => this.resolvedState() === "dark");

  constructor() {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const saved = readSavedTheme();
    this.preferenceState.set(saved ?? "system");
    this.syncDocumentTheme();

    const onSystemChange = () => {
      if (this.preferenceState() === "system") {
        this.syncDocumentTheme();
      }
    };
    this.mediaQuery.addEventListener("change", onSystemChange);
    this.destroyRef.onDestroy(() =>
      this.mediaQuery?.removeEventListener("change", onSystemChange)
    );
  }

  toggle(): void {
    this.setTheme(this.isDark() ? "light" : "dark");
  }

  setTheme(theme: DocsTheme): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.preferenceState.set(theme);
    try {
      if (theme === "system") {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, theme);
      }
    } catch {
      // The selected theme still works when storage is unavailable.
    }
    this.syncDocumentTheme();
  }

  private syncDocumentTheme(): void {
    const preference = this.preferenceState();
    const resolved =
      preference === "system"
        ? (this.mediaQuery?.matches
          ? "dark"
          : "light")
        : preference;
    this.resolvedState.set(resolved);
    document.documentElement.classList.toggle("dark", resolved === "dark");
    document.documentElement.style.colorScheme = resolved;
  }
}

@Component({
  imports: [BrnButton, NgIcon],
  providers: [provideIcons({ lucideMoon, lucideSun })],
  selector: "docs-theme-toggle",
  template: `
    <button
      brnButton
      type="button"
      class="ngxdocs-icon-button ngxdocs-theme-toggle"
      [attr.aria-label]="
        theme.isDark() ? 'Switch to light theme' : 'Switch to dark theme'
      "
      [attr.aria-pressed]="theme.isDark()"
      [attr.data-theme]="theme.resolvedTheme()"
      (click)="theme.toggle()"
    >
      <ng-icon
        name="lucideMoon"
        class="ngxdocs-theme-moon"
        size="18"
        aria-hidden="true"
      />
      <ng-icon
        name="lucideSun"
        class="ngxdocs-theme-sun"
        size="18"
        aria-hidden="true"
      />
    </button>
  `,
})
export class ThemeToggle {
  protected readonly theme = inject(ThemeService);
}

function readSavedTheme(): Theme | undefined {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === "light" || saved === "dark" ? saved : undefined;
  } catch {
    return undefined;
  }
}
