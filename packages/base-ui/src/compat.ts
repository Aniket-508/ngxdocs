import type { EnvironmentProviders, Signal } from "@angular/core";
import {
  ChangeDetectionStrategy,
  Component,
  InjectionToken,
  inject,
  input,
  makeEnvironmentProviders,
  output,
  signal,
} from "@angular/core";
import { BrnButton } from "@spartan-ng/brain/button";
import {
  BrnCollapsible,
  BrnCollapsibleContent,
  BrnCollapsibleTrigger,
} from "@spartan-ng/brain/collapsible";
import {
  BrnPopover,
  BrnPopoverContent,
  BrnPopoverTrigger,
} from "@spartan-ng/brain/popover";
import type {
  DocsPage,
  DocsSearchResult,
  DocsTocItem,
  RepositoryMetadata,
  SidebarNode,
} from "ngxdocs-core";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[attr.data-dismissible]": "dismissible() || null", role: "status" },
  selector: "ngxdocs-base-banner",
  template: `@if (visible()) {
    <div>
      <ng-content />
      @if (dismissible()) {
        <button type="button" aria-label="Dismiss" (click)="visible.set(false)">
          ×
        </button>
      }
    </div>
  }`,
})
export class BaseBanner {
  readonly dismissible = input(false);
  readonly visible = signal(true);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[attr.data-variant]": "variant()" },
  imports: [BrnButton],
  selector: "ngxdocs-base-button",
  template: `<button
    brnButton
    [type]="type()"
    [disabled]="disabled()"
    (click)="pressed.emit()"
  >
    <ng-content />
  </button>`,
})
export class BaseButton {
  readonly variant = input<"primary" | "secondary" | "ghost">("primary");
  readonly type = input<"button" | "submit" | "reset">("button");
  readonly disabled = input(false);
  readonly pressed = output<void>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BrnCollapsible, BrnCollapsibleContent, BrnCollapsibleTrigger],
  selector: "ngxdocs-base-collapsible",
  template: `<div
    brnCollapsible
    [expanded]="open()"
    (expandedChange)="openChange.emit($event)"
  >
    <button brnCollapsibleTrigger class="ngxdocs-collapsible-trigger">
      {{ title() }}
    </button>
    <div brnCollapsibleContent class="ngxdocs-collapsible-content">
      <ng-content />
    </div>
  </div>`,
})
export class BaseCollapsible {
  readonly title = input.required<string>();
  readonly open = input(false);
  readonly openChange = output<boolean>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BrnPopover, BrnPopoverContent, BrnPopoverTrigger],
  selector: "ngxdocs-base-popover",
  template: `<div brnPopover>
    <button brnPopoverTrigger>{{ label() }}</button>
    <ng-template brnPopoverContent>
      <section class="ngxdocs-popover-content"><ng-content /></section>
    </ng-template>
  </div>`,
})
export class BasePopover {
  readonly label = input("Open");
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { tabindex: "0" },
  selector: "ngxdocs-base-scroll-area",
  template: `<ng-content />`,
})
export class BaseScrollArea {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-base-search-dialog",
  template: `
    <section role="search" [attr.aria-label]="label()">
      <input
        type="search"
        [value]="query()"
        [placeholder]="placeholder()"
        (input)="queryChange.emit($any($event.target).value)"
      />
      <ul role="listbox">
        @for (result of results(); track result.page.slug) {
          <li>
            <a [href]="result.page.href"
              ><strong>{{ result.page.title }}</strong
              ><span>{{ result.excerpt }}</span></a
            >
          </li>
        } @empty {
          <li aria-disabled="true">{{ emptyText() }}</li>
        }
      </ul>
    </section>
  `,
})
export class BaseSearchDialog {
  readonly label = input("Search documentation");
  readonly placeholder = input("Search docs");
  readonly emptyText = input("No results");
  readonly query = input("");
  readonly results = input<readonly DocsSearchResult[]>([]);
  readonly queryChange = output<string>();
}

export interface BaseFileItem {
  name: string;
  type?: "file" | "folder";
  children?: readonly BaseFileItem[];
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [],
  selector: "ngxdocs-base-files",
  template: `<ul>
    @for (item of items(); track item.name) {
      <li [attr.data-type]="item.type ?? 'file'">
        {{ item.name }}
        @if (item.children?.length) {
          <ngxdocs-base-files [items]="item.children!" />
        }
      </li>
    }
  </ul>`,
})
export class BaseFiles {
  readonly items = input.required<readonly BaseFileItem[]>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-base-github-info",
  template: `<a [href]="repository().url" target="_blank" rel="noreferrer"
    ><strong>{{ repository().owner }}/{{ repository().repository }}</strong
    ><span>★ {{ repository().stars }} · {{ repository().forks }} forks</span></a
  >`,
})
export class BaseGithubInfo {
  readonly repository = input.required<RepositoryMetadata>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-base-heading",
  template: `<h2 [id]="id()">
    <ng-content /><a [href]="'#' + id()" aria-label="Link to this section">#</a>
  </h2>`,
})
export class BaseHeading {
  readonly id = input.required<string>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-base-image-zoom",
  template: `<button type="button" (click)="zoomed.set(true)">
      <img [src]="src()" [alt]="alt()" />
    </button>
    @if (zoomed()) {
      <div role="dialog" aria-modal="true" (click)="zoomed.set(false)">
        <img [src]="src()" [alt]="alt()" />
      </div>
    }`,
})
export class BaseImageZoom {
  readonly src = input.required<string>();
  readonly alt = input("");
  readonly zoomed = signal(false);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-base-inline-toc",
  template: `<nav [attr.aria-label]="label()">
    <ol>
      @for (item of items(); track item.id) {
        <li [attr.data-depth]="item.level">
          <a [href]="'#' + item.id">{{ item.text }}</a>
        </li>
      }
    </ol>
  </nav>`,
})
export class BaseInlineToc {
  readonly label = input("On this page");
  readonly items = input<readonly DocsTocItem[]>([]);
}

export interface BaseTypeProperty {
  name: string;
  type: string;
  description?: string;
  required?: boolean;
  default?: string;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-base-type-table",
  template: `<table>
    <thead>
      <tr>
        <th>Property</th>
        <th>Type</th>
        <th>Description</th>
      </tr>
    </thead>
    <tbody>
      @for (property of properties(); track property.name) {
        <tr>
          <td>
            <code>{{ property.name }}</code>
            @if (property.required) {
              <span aria-label="required">*</span>
            }
          </td>
          <td>
            <code>{{ property.type }}</code>
          </td>
          <td>
            {{ property.description }}
            @if (property.default) {
              <small>Default: {{ property.default }}</small>
            }
          </td>
        </tr>
      }
    </tbody>
  </table>`,
})
export class BaseTypeTable {
  readonly properties = input.required<readonly BaseTypeProperty[]>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[attr.data-active]": "active() || null" },
  selector: "ngxdocs-base-sidebar-link",
  template: `<a [href]="href()" [attr.aria-current]="active() ? 'page' : null"
    ><ng-content
  /></a>`,
})
export class BaseSidebarLink {
  readonly href = input.required<string>();
  readonly active = input(false);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-base-navbar",
  template: `<nav [attr.aria-label]="label()">
    <a [href]="homeHref()">{{ brand() }}</a
    ><ng-content />
  </nav>`,
})
export class BaseNavbar {
  readonly label = input("Main navigation");
  readonly homeHref = input("/");
  readonly brand = input("Documentation");
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-base-not-found",
  template: `<main>
    <p>404</p>
    <h1>{{ title() }}</h1>
    <p>{{ description() }}</p>
    <a [href]="homeHref()">{{ action() }}</a>
  </main>`,
})
export class BaseNotFound {
  readonly title = input("Page not found");
  readonly description = input("The page you requested does not exist.");
  readonly action = input("Return home");
  readonly homeHref = input("/");
}

export interface BaseUiTranslations {
  search: string;
  searchNoResult: string;
  toc: string;
  previousPage: string;
  nextPage: string;
  chooseLanguage: string;
}

export const defaultBaseUiTranslations: BaseUiTranslations = {
  chooseLanguage: "Choose language",
  nextPage: "Next page",
  previousPage: "Previous page",
  search: "Search",
  searchNoResult: "No results found",
  toc: "On this page",
};

export const BASE_UI_I18N = new InjectionToken<BaseUiTranslations>(
  "BASE_UI_I18N",
  {
    factory: () => defaultBaseUiTranslations,
  }
);
export const BASE_UI_SEARCH = new InjectionToken<{
  search(query: string): Promise<readonly DocsSearchResult[]>;
}>("BASE_UI_SEARCH");
export const BASE_UI_TREE = new InjectionToken<readonly SidebarNode[]>(
  "BASE_UI_TREE"
);

export function provideBaseUi(
  options: {
    translations?: Partial<BaseUiTranslations>;
    search?: { search(query: string): Promise<readonly DocsSearchResult[]> };
    tree?: readonly SidebarNode[];
  } = {}
): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: BASE_UI_I18N,
      useValue: { ...defaultBaseUiTranslations, ...options.translations },
    },
    ...(options.search
      ? [{ provide: BASE_UI_SEARCH, useValue: options.search }]
      : []),
    ...(options.tree
      ? [{ provide: BASE_UI_TREE, useValue: options.tree }]
      : []),
  ]);
}

export function injectBaseUiI18n(): BaseUiTranslations {
  return inject(BASE_UI_I18N);
}
export function injectBaseUiSearch() {
  return inject(BASE_UI_SEARCH);
}
export function injectBaseUiTree() {
  return inject(BASE_UI_TREE);
}

export function createCopyButtonState(
  value: string,
  write: (value: string) => Promise<void> = (text) =>
    navigator.clipboard.writeText(text)
) {
  const copied = signal(false);
  return {
    copied: copied.asReadonly(),
    async copy() {
      await write(value);
      copied.set(true);
    },
    reset() {
      copied.set(false);
    },
  };
}

export function createFooterItems(pages: readonly DocsPage[], slug: string) {
  const index = pages.findIndex((page) => page.slug === slug);
  return {
    next: index !== -1 ? pages[index + 1] : undefined,
    previous: index > 0 ? pages[index - 1] : undefined,
  };
}

export function createScrollTopState(initial = true): {
  readonly isTop: Signal<boolean>;
  update(offset: number): void;
} {
  const isTop = signal(initial);
  return {
    isTop: isTop.asReadonly(),
    update: (offset) => isTop.set(offset <= 0),
  };
}

export function createSearchController(client: {
  search(query: string): Promise<readonly DocsSearchResult[]>;
}) {
  const query = signal("");
  const results = signal<readonly DocsSearchResult[]>([]);
  const loading = signal(false);
  return {
    loading: loading.asReadonly(),
    query,
    results: results.asReadonly(),
    async search(value: string) {
      query.set(value);
      loading.set(true);
      try {
        results.set(await client.search(value));
      } finally {
        loading.set(false);
      }
    },
  };
}
