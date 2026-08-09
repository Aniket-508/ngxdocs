import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
  signal,
} from "@angular/core";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-dialog",
  template: `<ng-content />
    @if (open()) {
      <div role="dialog" aria-modal="true">
        <ng-content select="[dialog-content]" />
      </div>
    }`,
})
export class Dialog {
  readonly open = signal(false);
}
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "button[ngxdocsDialogTrigger]",
  template: `<ng-content />`,
})
export class DialogTrigger {
  readonly triggered = output<void>();
}
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-dialog-content",
  template: `<ng-content />`,
})
export class DialogContent {}
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-dialog-title",
  template: `<h2>{{ text() }}</h2>`,
})
export class DialogTitle {
  readonly text = input("");
}
export {
  DialogContent as DialogPortal,
  DialogContent as DialogClose,
  DialogContent as DialogOverlay,
  DialogContent as DialogHeader,
  DialogContent as DialogFooter,
  DialogContent as DialogDescription,
};
