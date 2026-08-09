import { NgTemplateOutlet } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  TemplateRef,
  computed,
  contentChildren,
  inject,
  input,
  output,
  signal,
} from "@angular/core";
import { NgIcon, provideIcons } from "@ng-icons/core";
import { lucideCheck, lucideCopy } from "@ng-icons/lucide";
import {
  BrnCollapsible,
  BrnCollapsibleContent,
  BrnCollapsibleTrigger,
} from "@spartan-ng/brain/collapsible";
import {
  BrnTabs,
  BrnTabsContent,
  BrnTabsList,
  BrnTabsTrigger,
} from "@spartan-ng/brain/tabs";
import type { DocsTocItem, SidebarNode } from "ngxdocs-core";

export type BaseLayoutVariant = "docs" | "home" | "notebook" | "glass" | "flux";

@Directive({ selector: "ng-template[ngxdocsSlot]" })
export class NgxdocsSlot {
  readonly name = input.required<string>({ alias: "ngxdocsSlot" });
  readonly template = inject(TemplateRef<unknown>);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[attr.data-layout]": "variant()" },
  imports: [NgTemplateOutlet],
  selector: "ngxdocs-base-layout",
  template: `
    @if (slot("banner"); as banner) {
      <aside data-slot="banner">
        <ng-container [ngTemplateOutlet]="banner.template" />
      </aside>
    }
    <header data-slot="header">
      @if (slot("header"); as header) {
        <ng-container [ngTemplateOutlet]="header.template" />
      }
    </header>
    <div data-slot="container">
      <aside data-slot="sidebar">
        @if (slot("sidebar"); as sidebar) {
          <ng-container [ngTemplateOutlet]="sidebar.template" />
        }
      </aside>
      <main data-slot="main"><ng-content /></main>
      <aside data-slot="aside">
        @if (slot("aside"); as aside) {
          <ng-container [ngTemplateOutlet]="aside.template" />
        }
      </aside>
    </div>
    <footer data-slot="footer">
      @if (slot("footer"); as footer) {
        <ng-container [ngTemplateOutlet]="footer.template" />
      }
    </footer>
  `,
})
export class BaseLayout {
  readonly variant = input<BaseLayoutVariant>("docs");
  readonly slots = contentChildren(NgxdocsSlot);
  readonly slot = (name: string): NgxdocsSlot | undefined =>
    this.slots().find((candidate) => candidate.name() === name);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[attr.data-full]": "full() || null" },
  imports: [NgTemplateOutlet],
  selector: "ngxdocs-base-page",
  template: `
    <nav aria-label="Breadcrumb" data-slot="breadcrumb">
      @if (slot("breadcrumb"); as breadcrumb) {
        <ng-container [ngTemplateOutlet]="breadcrumb.template" />
      }
    </nav>
    <article data-slot="article"><ng-content /></article>
    @if (toc().length) {
      <nav aria-label="Table of contents" data-slot="toc">
        <ol>
          @for (item of toc(); track item.id) {
            <li [attr.data-depth]="item.level">
              <a [href]="'#' + item.id">{{ item.text }}</a>
            </li>
          }
        </ol>
      </nav>
    }
    <nav aria-label="Pagination" data-slot="pagination">
      @if (slot("pagination"); as pagination) {
        <ng-container [ngTemplateOutlet]="pagination.template" />
      }
    </nav>
  `,
})
export class BasePage {
  readonly toc = input<readonly DocsTocItem[]>([]);
  readonly full = input(false);
  readonly slots = contentChildren(NgxdocsSlot);
  readonly slot = (name: string): NgxdocsSlot | undefined =>
    this.slots().find((candidate) => candidate.name() === name);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  selector: "ngxdocs-base-sidebar",
  template: `
    <nav [attr.aria-label]="label()">
      <ng-container
        *ngTemplateOutlet="tree; context: { $implicit: items(), depth: 0 }"
      ></ng-container>
    </nav>
    <ng-template #tree let-nodes let-depth="depth">
      <ul>
        @for (node of nodes; track trackNode(node)) {
          <li [attr.data-kind]="node.kind" [attr.data-depth]="depth">
            @if (node.kind === "doc") {
              <a [href]="basePath() + '/' + node.id">{{ node.label }}</a>
            } @else if (node.kind === "category") {
              <details [open]="node.defaultOpen">
                <summary>{{ node.label }}</summary>
                <ng-container
                  *ngTemplateOutlet="
                    tree;
                    context: { $implicit: node.items, depth: depth + 1 }
                  "
                ></ng-container>
              </details>
            } @else if (node.kind === "separator") {
              <span>{{ node.label }}</span>
            } @else {
              <hr />
            }
          </li>
        }
      </ul>
    </ng-template>
  `,
})
export class BaseSidebar {
  readonly items = input.required<readonly SidebarNode[]>();
  readonly basePath = input("/docs");
  readonly label = input("Documentation");
  readonly trackNode = (node: SidebarNode): string =>
    node.kind === "doc"
      ? `doc:${node.id}`
      : `${node.kind}:${"label" in node ? node.label : "break"}`;
}

export interface BaseTabItem {
  id: string;
  label: string;
  panel: string;
  disabled?: boolean;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BrnTabs, BrnTabsContent, BrnTabsList, BrnTabsTrigger],
  selector: "ngxdocs-base-tabs",
  template: `
    <div brnTabs [brnTabs]="active()" (brnTabsChange)="select($event)">
      <div brnTabsList class="ngxdocs-tab-list" [attr.aria-label]="label()">
        @for (item of items(); track item.id) {
          <button
            brnTabsTrigger
            [brnTabsTrigger]="item.id"
            [disabled]="item.disabled"
          >
            {{ item.label }}
          </button>
        }
      </div>
      @if (activeItem(); as item) {
        <section class="ngxdocs-tab-content" [brnTabsContent]="item.id">
          {{ item.panel }}
        </section>
      }
    </div>
  `,
})
export class BaseTabs {
  readonly items = input.required<readonly BaseTabItem[]>();
  readonly value = input<string>();
  readonly label = input("Tabs");
  readonly valueChange = output<string>();
  private readonly internal = signal("");
  readonly active = computed(
    () => this.value() || this.internal() || this.items()[0]?.id || ""
  );
  readonly activeItem = computed(() =>
    this.items().find((item) => item.id === this.active())
  );

  select(id: string | undefined): void {
    if (!id) {
      return;
    }
    const item = this.items().find((candidate) => candidate.id === id);
    if (!item || item.disabled) {
      return;
    }
    this.internal.set(id);
    this.valueChange.emit(id);
  }
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[attr.data-type]": "type()", role: "note" },
  selector: "ngxdocs-base-callout",
  template: `
    @if (title()) {
      <strong>{{ title() }}</strong>
    }
    <ng-content />
  `,
})
export class BaseCallout {
  readonly type = input<"info" | "note" | "tip" | "warning" | "danger">("info");
  readonly title = input("");
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon],
  providers: [provideIcons({ lucideCheck, lucideCopy })],
  selector: "ngxdocs-base-code-block",
  template: `
    <figure>
      @if (title()) {
        <figcaption>{{ title() }}</figcaption>
      }
      <pre><code [attr.data-language]="language()">{{ code() }}</code></pre>
      <button type="button" class="ngxdocs-copy-button" (click)="copy()">
        <ng-icon
          [name]="copied() ? 'lucideCheck' : 'lucideCopy'"
          aria-hidden="true"
        />
        <span>{{ copied() ? "Copied" : "Copy" }}</span>
      </button>
    </figure>
  `,
})
export class BaseCodeBlock {
  readonly code = input.required<string>();
  readonly language = input("text");
  readonly title = input("");
  readonly copied = signal(false);

  async copy(): Promise<void> {
    await globalThis.navigator?.clipboard?.writeText(this.code());
    this.copied.set(true);
  }
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BrnCollapsible, BrnCollapsibleContent, BrnCollapsibleTrigger],
  selector: "ngxdocs-base-accordion",
  template: `<div brnCollapsible [expanded]="open()">
    <button brnCollapsibleTrigger class="ngxdocs-accordion-trigger">
      {{ title() }}
    </button>
    <div brnCollapsibleContent class="ngxdocs-accordion-content">
      <ng-content />
    </div>
  </div>`,
})
export class BaseAccordion {
  readonly title = input.required<string>();
  readonly open = input(false);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-base-card",
  template: `<article>
    <header><ng-content select="[card-title]" /></header>
    <ng-content />
  </article>`,
})
export class BaseCard {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: "list" },
  selector: "ngxdocs-base-steps",
  template: `<ng-content />`,
})
export class BaseSteps {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: "listitem" },
  selector: "ngxdocs-base-step",
  template: `<section>
    <h3>{{ title() }}</h3>
    <ng-content />
  </section>`,
})
export class BaseStep {
  readonly title = input.required<string>();
}

export const BASE_UI_COMPONENTS = [
  BaseLayout,
  BasePage,
  BaseSidebar,
  BaseTabs,
  BaseCallout,
  BaseCodeBlock,
  BaseAccordion,
  BaseCard,
  BaseSteps,
  BaseStep,
] as const;

export * from "./compat";
