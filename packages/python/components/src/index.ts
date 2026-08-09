import {
  ChangeDetectionStrategy,
  Component,
  contentChildren,
  effect,
  input,
  signal,
} from "@angular/core";

const cardStyles = `
  :host { display: block; border: 1px solid var(--ngxdocs-border, #d4d4d8); border-radius: .75rem; padding: .9rem; margin: 1rem 0; }
  header { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; font-family: var(--font-mono, monospace); }
  .badge { border: 1px solid currentColor; border-radius: .45rem; padding: .1rem .4rem; font-size: .75rem; }
  code { font-family: var(--font-mono, monospace); }
`;

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-py-function",
  styles: cardStyles,
  template: `<header>
      <span class="badge">func</span><strong>{{ name() }}</strong
      ><code>{{ type() }}</code>
    </header>
    <ng-content />`,
})
export class PyFunction {
  readonly name = input.required<string>();
  readonly type = input.required<string>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-py-attribute",
  styles: cardStyles,
  template: `<header>
      <span class="badge">attribute</span><strong>{{ name() }}</strong>
      @if (type()) {
        <code>{{ type() }}</code>
      }
    </header>
    @if (value()) {
      <code>= {{ value() }}</code>
    }
    <ng-content />`,
})
export class PyAttribute {
  readonly name = input.required<string>();
  readonly type = input<string>();
  readonly value = input<string>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-py-parameter",
  styles: cardStyles,
  template: `<header>
      <span class="badge">param</span><strong>{{ name() }}</strong>
      @if (type()) {
        <code>{{ type() }}</code>
      }
    </header>
    @if (value()) {
      <code>= {{ value() }}</code>
    }
    <ng-content />`,
})
export class PyParameter {
  readonly name = input.required<string>();
  readonly type = input<string>();
  readonly value = input<string>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-py-source-code",
  template: `<details>
    <summary>Source Code</summary>
    <ng-content />
  </details>`,
})
export class PySourceCode {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-py-function-return",
  styles: cardStyles,
  template: `<header>
      <strong>Returns</strong><code>{{ type() || "None" }}</code>
    </header>
    <ng-content />`,
})
export class PyFunctionReturn {
  readonly type = input<string>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[attr.hidden]": "visible() ? null : ''" },
  selector: "ngxdocs-py-tab",
  template: `<ng-content />`,
})
export class Tab {
  readonly value = input.required<string>();
  readonly visible = signal(false);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-py-tabs",
  template: `<div role="tablist">
      @for (tab of tabs(); track tab.value(); let index = $index) {
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="active() === index"
          (click)="select(index)"
        >
          {{ tab.value() }}
        </button>
      }
    </div>
    <ng-content />`,
})
export class Tabs {
  readonly tabs = contentChildren(Tab);
  readonly active = signal(0);

  constructor() {
    effect(() => {
      const active = Math.min(
        this.active(),
        Math.max(0, this.tabs().length - 1)
      );
      this.tabs().forEach((tab, index) => tab.visible.set(index === active));
    });
  }

  select(index: number): void {
    this.active.set(index);
  }
}
