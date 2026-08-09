import type { OnDestroy } from "@angular/core";
import {
  ChangeDetectionStrategy,
  Component,
  InjectionToken,
  forwardRef,
  inject,
  input,
  signal,
} from "@angular/core";

const POPUP_CONTEXT = new InjectionToken<Popup>("NGXDOCS_TWOSLASH_POPUP");

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: POPUP_CONTEXT, useExisting: forwardRef(() => Popup) }],
  selector: "ngxdocs-popup",
  template: `<ng-content />`,
})
export class Popup implements OnDestroy {
  readonly delay = input(300);
  readonly open = signal(false);
  private openTimer: ReturnType<typeof setTimeout> | undefined;
  private closeTimer: ReturnType<typeof setTimeout> | undefined;

  handleOpen(event: PointerEvent): void {
    if (event.pointerType === "touch") {
      return;
    }
    if (this.closeTimer) {
      clearTimeout(this.closeTimer);
    }
    this.openTimer = setTimeout(() => this.open.set(true), this.delay());
  }

  handleClose(event: PointerEvent): void {
    if (event.pointerType === "touch") {
      return;
    }
    if (this.openTimer) {
      clearTimeout(this.openTimer);
    }
    this.closeTimer = setTimeout(() => this.open.set(false), this.delay());
  }

  toggle(): void {
    this.open.update((value) => !value);
  }

  ngOnDestroy(): void {
    if (this.openTimer) {
      clearTimeout(this.openTimer);
    }
    if (this.closeTimer) {
      clearTimeout(this.closeTimer);
    }
  }
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "twoslash-hover" },
  selector: "ngxdocs-popup-trigger",
  template: `
    <button
      type="button"
      class="twoslash-hover"
      [attr.aria-expanded]="context.open()"
      (pointerenter)="context.handleOpen($event)"
      (pointerleave)="context.handleClose($event)"
      (click)="context.toggle()"
    >
      <ng-content />
    </button>
  `,
})
export class PopupTrigger {
  protected readonly context = inject(POPUP_CONTEXT);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "(pointerenter)": "context.handleOpen($event)",
    "(pointerleave)": "context.handleClose($event)",
    "[attr.data-closed]": 'context.open() ? null : ""',
    "[attr.data-open]": 'context.open() ? "" : null',
    "[hidden]": "!context.open()",
    class: "fd-twoslash-popover",
    role: "tooltip",
  },
  selector: "ngxdocs-popup-content",
  template: `<ng-content />`,
})
export class PopupContent {
  protected readonly context = inject(POPUP_CONTEXT);
}

export interface TwoslashPopupValue {
  text: string;
  documentation?: string;
  tags?: readonly { name: string; text: string }[];
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-twoslash-popup", role: "tooltip" },
  selector: "ngxdocs-twoslash-popup",
  template: `
    <code>{{ value().text }}</code>
    @if (value().documentation) {
      <span>{{ value().documentation }}</span>
    }
    @for (tag of value().tags ?? []; track tag.name + tag.text) {
      <small
        ><strong>&#64;{{ tag.name }}</strong> {{ tag.text }}</small
      >
    }
  `,
})
export class TwoslashPopup {
  readonly value = input.required<TwoslashPopupValue>();
}
