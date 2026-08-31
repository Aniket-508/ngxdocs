import { isPlatformBrowser } from "@angular/common";
import {
  Component,
  PLATFORM_ID,
  computed,
  contentChildren,
  effect,
  inject,
  input,
  signal,
} from "@angular/core";
import { NgIcon, provideIcons } from "@ng-icons/core";
import {
  lucideCheck,
  lucideCopy,
  lucideInfo,
  lucideLightbulb,
  lucideTriangleAlert,
} from "@ng-icons/lucide";
import { BaseAccordion } from "@ngxdocs/base-ui";
import {
  BrnTabs,
  BrnTabsContent,
  BrnTabsList,
  BrnTabsTrigger,
} from "@spartan-ng/brain/tabs";

export type CalloutType = "note" | "info" | "tip" | "warning" | "caution";

@Component({
  host: { "[attr.data-type]": "type()", class: "ngxdocs-callout" },
  imports: [NgIcon],
  providers: [
    provideIcons({ lucideInfo, lucideLightbulb, lucideTriangleAlert }),
  ],
  selector: "ngxdocs-callout",
  template: `
    <span class="ngxdocs-callout-accent" aria-hidden="true"></span>
    <ng-icon
      class="ngxdocs-callout-icon"
      [name]="iconName()"
      aria-hidden="true"
    />
    <div class="ngxdocs-callout-content">
      @if (title()) {
        <p class="ngxdocs-callout-title">{{ title() }}</p>
      }
      <div class="ngxdocs-callout-description">
        <ng-content />
      </div>
    </div>
  `,
})
export class Callout {
  readonly type = input<CalloutType>("note");
  readonly title = input<string>();
  readonly iconName = computed(() => {
    if (this.type() === "tip") {
      return "lucideLightbulb";
    }
    if (this.type() === "warning" || this.type() === "caution") {
      return "lucideTriangleAlert";
    }
    return "lucideInfo";
  });
}

@Component({
  host: { class: "ngxdocs-cards" },
  selector: "ngxdocs-cards",
  template: `<ng-content />`,
})
export class Cards {}

@Component({
  host: { class: "ngxdocs-card" },
  selector: "ngxdocs-card",
  template: `
    @if (href()) {
      <a class="ngxdocs-card-link" [href]="href()">
        <span class="ngxdocs-card-title">{{ title() }}</span>
        @if (description()) {
          <span class="ngxdocs-card-description">{{ description() }}</span>
        }
        <ng-content />
      </a>
    } @else {
      <span class="ngxdocs-card-title">{{ title() }}</span>
      @if (description()) {
        <span class="ngxdocs-card-description">{{ description() }}</span>
      }
      <ng-content />
    }
  `,
})
export class Card {
  readonly title = input.required<string>();
  readonly description = input<string>();
  readonly href = input<string>();
}

@Component({
  host: { class: "ngxdocs-steps" },
  selector: "ngxdocs-steps",
  template: `<ng-content />`,
})
export class Steps {}

@Component({
  host: { class: "ngxdocs-step" },
  selector: "ngxdocs-step",
  template: `
    <h3>{{ title() }}</h3>
    <ng-content />
  `,
})
export class Step {
  readonly title = input.required<string>();
}

@Component({
  host: {
    "[attr.hidden]": "visible() ? null : ''",
    class: "ngxdocs-tab-panel",
  },
  selector: "ngxdocs-tab",
  template: `<ng-content />`,
})
export class Tab {
  readonly label = input.required<string>();
  readonly value = input<string>();
  readonly visible = signal(false);
}

@Component({
  host: { class: "ngxdocs-tabs" },
  imports: [BrnTabs, BrnTabsContent, BrnTabsList, BrnTabsTrigger],
  selector: "ngxdocs-tabs",
  template: `
    <div
      brnTabs
      [brnTabs]="activeValue()"
      (brnTabsChange)="selectValue($event)"
    >
      <div brnTabsList class="ngxdocs-tab-list" [attr.aria-label]="label()">
        @for (tab of tabs(); track tabValue(tab, $index); let index = $index) {
          <button brnTabsTrigger [brnTabsTrigger]="tabValue(tab, index)">
            {{ tab.label() }}
          </button>
        }
      </div>
      <div class="ngxdocs-tab-content" [brnTabsContent]="activeValue()">
        <ng-content />
      </div>
    </div>
  `,
})
export class Tabs {
  readonly label = input("Tabs");
  readonly groupId = input<string>();
  readonly persist = input(false);
  readonly tabs = contentChildren(Tab);
  readonly active = signal(0);
  readonly activeValue = computed(() => {
    const tabs = this.tabs();
    const index = Math.min(this.active(), Math.max(0, tabs.length - 1));
    const tab = tabs[index];
    return tab ? this.tabValue(tab, index) : "tab-0";
  });
  private readonly platformId = inject(PLATFORM_ID);
  private restoredGroup?: string;

  constructor() {
    effect(() => {
      const tabs = this.tabs();
      const active = Math.min(this.active(), Math.max(0, tabs.length - 1));
      tabs.forEach((tab, index) => tab.visible.set(index === active));
    });
    effect(() => {
      const tabs = this.tabs();
      const groupId = this.groupId();
      if (
        tabs.length === 0 ||
        !groupId ||
        !this.persist() ||
        !isPlatformBrowser(this.platformId) ||
        this.restoredGroup === groupId
      ) {
        return;
      }
      const value = localStorage.getItem(`ngxdocs:tabs:${groupId}`);
      const index = tabs.findIndex(
        (tab, tabIndex) => this.tabValue(tab, tabIndex) === value
      );
      this.restoredGroup = groupId;
      if (index !== -1) {
        this.active.set(index);
      }
    });
  }

  select(index: number): void {
    this.active.set(index);
    const groupId = this.groupId();
    const tab = this.tabs()[index];
    if (
      groupId &&
      tab &&
      this.persist() &&
      isPlatformBrowser(this.platformId)
    ) {
      localStorage.setItem(
        `ngxdocs:tabs:${groupId}`,
        this.tabValue(tab, index)
      );
    }
  }

  selectValue(value: string | undefined): void {
    if (!value) {
      return;
    }
    const index = this.tabs().findIndex(
      (tab, tabIndex) => this.tabValue(tab, tabIndex) === value
    );
    if (index !== -1) {
      this.select(index);
    }
  }

  tabValue(tab: Tab, index: number): string {
    return tab.value() || `tab-${index}`;
  }
}

@Component({
  host: { class: "ngxdocs-accordion" },
  imports: [BaseAccordion],
  selector: "ngxdocs-accordion",
  template: `<ngxdocs-base-accordion [title]="title()" [open]="open()">
    <div class="ngxdocs-accordion-content"><ng-content /></div>
  </ngxdocs-base-accordion>`,
})
export class Accordion {
  readonly title = input.required<string>();
  readonly open = input(false);
}

@Component({
  host: { class: "ngxdocs-files" },
  selector: "ngxdocs-files",
  template: `<ng-content />`,
})
export class Files {}

@Component({
  host: { class: "ngxdocs-file" },
  selector: "ngxdocs-file",
  template: `<code>{{ name() }}</code
    ><ng-content />`,
})
export class FileEntry {
  readonly name = input.required<string>();
}

export interface TypeTableEntry {
  name: string;
  type: string;
  description?: string;
  required?: boolean;
  default?: string;
}

@Component({
  host: { class: "ngxdocs-type-table" },
  selector: "ngxdocs-type-table",
  template: `
    <div class="ngxdocs-table-scroll">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Type</th>
            <th>Description</th>
            <th>Default</th>
          </tr>
        </thead>
        <tbody>
          @for (entry of entries(); track entry.name) {
            <tr>
              <td>
                <code>{{ entry.name }}</code>
                @if (entry.required) {
                  <span>*</span>
                }
              </td>
              <td>
                <code>{{ entry.type }}</code>
              </td>
              <td>{{ entry.description }}</td>
              <td>
                <code>{{ entry.default ?? "—" }}</code>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class TypeTable {
  readonly entries = input.required<readonly TypeTableEntry[]>();
}

@Component({
  host: { class: "ngxdocs-banner" },
  selector: "ngxdocs-banner",
  template: `<ng-content />`,
})
export class Banner {}

@Component({
  host: { class: "ngxdocs-code-block" },
  imports: [NgIcon],
  providers: [provideIcons({ lucideCheck, lucideCopy })],
  selector: "ngxdocs-code-block",
  template: `
    <div class="ngxdocs-code-header">
      <span>{{ title() || language() }}</span>
      <button type="button" (click)="copy()">
        @if (copied()) {
          <ng-icon name="lucideCheck" aria-hidden="true" />
        } @else {
          <ng-icon name="lucideCopy" aria-hidden="true" />
        }
        <span>{{ copied() ? "Copied" : "Copy" }}</span>
      </button>
    </div>
    <pre><code [attr.data-language]="language()">{{ code() }}</code></pre>
  `,
})
export class CodeBlock {
  readonly code = input.required<string>();
  readonly language = input("text");
  readonly title = input<string>();
  readonly copied = signal(false);

  async copy(): Promise<void> {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }
    await navigator.clipboard.writeText(this.code());
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1500);
  }
}
