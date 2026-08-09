import { BaseAccordion } from "@ngxdocs/base-ui";
import { Component, computed, contentChildren, effect, input, signal } from "@angular/core";
import { NgIcon, provideIcons } from "@ng-icons/core";
import { lucideCheck, lucideCopy } from "@ng-icons/lucide";
import { BrnTabs, BrnTabsContent, BrnTabsList, BrnTabsTrigger } from "@spartan-ng/brain/tabs";

export type CalloutType = "note" | "info" | "tip" | "warning" | "caution";

@Component({
  selector: "ngxdocs-callout",
  host: { class: "ngxdocs-callout", "[attr.data-type]": "type()" },
  template: `
    @if (title()) {
      <strong class="ngxdocs-callout-title">{{ title() }}</strong>
    }
    <ng-content />
  `,
})
export class Callout {
  readonly type = input<CalloutType>("note");
  readonly title = input<string>();
}

@Component({
  selector: "ngxdocs-cards",
  host: { class: "ngxdocs-cards" },
  template: `<ng-content />`,
})
export class Cards {}

@Component({
  selector: "ngxdocs-card",
  host: { class: "ngxdocs-card" },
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
  selector: "ngxdocs-steps",
  host: { class: "ngxdocs-steps" },
  template: `<ng-content />`,
})
export class Steps {}

@Component({
  selector: "ngxdocs-step",
  host: { class: "ngxdocs-step" },
  template: `
    <h3>{{ title() }}</h3>
    <ng-content />
  `,
})
export class Step {
  readonly title = input.required<string>();
}

@Component({
  selector: "ngxdocs-tab",
  host: { class: "ngxdocs-tab-panel", "[attr.hidden]": "visible() ? null : ''" },
  template: `<ng-content />`,
})
export class Tab {
  readonly label = input.required<string>();
  readonly value = input<string>();
  readonly visible = signal(false);
}

@Component({
  selector: "ngxdocs-tabs",
  imports: [BrnTabs, BrnTabsContent, BrnTabsList, BrnTabsTrigger],
  host: { class: "ngxdocs-tabs" },
  template: `
    <div brnTabs [brnTabs]="activeValue()" (brnTabsChange)="selectValue($event)">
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
  readonly tabs = contentChildren(Tab);
  readonly active = signal(0);
  readonly activeValue = computed(() => {
    const tabs = this.tabs();
    const index = Math.min(this.active(), Math.max(0, tabs.length - 1));
    const tab = tabs[index];
    return tab ? this.tabValue(tab, index) : "tab-0";
  });

  constructor() {
    effect(() => {
      const tabs = this.tabs();
      const active = Math.min(this.active(), Math.max(0, tabs.length - 1));
      tabs.forEach((tab, index) => tab.visible.set(index === active));
    });
  }

  select(index: number): void {
    this.active.set(index);
  }

  selectValue(value: string | undefined): void {
    if (!value) return;
    const index = this.tabs().findIndex((tab, tabIndex) => this.tabValue(tab, tabIndex) === value);
    if (index >= 0) this.select(index);
  }

  tabValue(tab: Tab, index: number): string {
    return tab.value() || `tab-${index}`;
  }
}

@Component({
  selector: "ngxdocs-accordion",
  imports: [BaseAccordion],
  host: { class: "ngxdocs-accordion" },
  template: `<ngxdocs-base-accordion [title]="title()" [open]="open()">
    <div class="ngxdocs-accordion-content"><ng-content /></div>
  </ngxdocs-base-accordion>`,
})
export class Accordion {
  readonly title = input.required<string>();
  readonly open = input(false);
}

@Component({
  selector: "ngxdocs-files",
  host: { class: "ngxdocs-files" },
  template: `<ng-content />`,
})
export class Files {}

@Component({
  selector: "ngxdocs-file",
  host: { class: "ngxdocs-file" },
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
  selector: "ngxdocs-type-table",
  host: { class: "ngxdocs-type-table" },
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
  readonly entries = input.required<ReadonlyArray<TypeTableEntry>>();
}

@Component({
  selector: "ngxdocs-banner",
  host: { class: "ngxdocs-banner" },
  template: `<ng-content />`,
})
export class Banner {}

@Component({
  selector: "ngxdocs-code-block",
  imports: [NgIcon],
  providers: [provideIcons({ lucideCheck, lucideCopy })],
  host: { class: "ngxdocs-code-block" },
  template: `
    <div class="ngxdocs-code-header">
      <span>{{ title() || language() }}</span>
      <button type="button" (click)="copy()">
        <ng-icon [name]="copied() ? 'lucideCheck' : 'lucideCopy'" aria-hidden="true" />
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
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    await navigator.clipboard.writeText(this.code());
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1500);
  }
}
