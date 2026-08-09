import { Component, computed, inject, signal } from "@angular/core";
import { CONTENT_LOCALE } from "@analogjs/content";
import { NgIcon, provideIcons } from "@ng-icons/core";
import { lucideChevronDown, lucideGlobe2 } from "@ng-icons/lucide";
import { injectDocsConfig } from "ngxdocs-core";

@Component({
  selector: "docs-locale-picker",
  imports: [NgIcon],
  providers: [provideIcons({ lucideChevronDown, lucideGlobe2 })],
  template: `
    @if (locales().length > 1) {
      <div class="ngxdocs-locale-picker">
        <button
          type="button"
          class="ngxdocs-locale-trigger"
          aria-haspopup="menu"
          [attr.aria-expanded]="open()"
          (click)="open.set(!open())"
        >
          <ng-icon name="lucideGlobe2" size="16" aria-hidden="true" />
          {{ activeLabel() }}
          <ng-icon name="lucideChevronDown" size="14" aria-hidden="true" />
        </button>
        @if (open()) {
          <ul role="menu" class="ngxdocs-locale-menu">
            @for (loc of locales(); track loc.code) {
              <li>
                <button
                  type="button"
                  role="menuitem"
                  class="ngxdocs-locale-option"
                  [class.is-active]="loc.code === active()"
                  (click)="pick(loc.code)"
                >
                  {{ loc.label }}
                </button>
              </li>
            }
          </ul>
        }
      </div>
    }
  `,
})
export class LocalePicker {
  private readonly config = injectDocsConfig();
  private readonly currentLocale = inject(CONTENT_LOCALE, { optional: true });
  private readonly switchLocale = this.config.switchLocaleFactory?.();

  protected readonly locales = computed(() => this.config.locales?.list ?? []);
  protected readonly open = signal(false);

  protected readonly active = computed(
    () => this.currentLocale ?? this.config.locales?.default ?? "",
  );
  protected readonly activeLabel = computed(() => {
    const code = this.active();
    return this.locales().find((l) => l.code === code)?.label ?? code;
  });

  protected pick(code: string): void {
    this.open.set(false);
    this.switchLocale?.(code);
  }
}
