import { ChangeDetectionStrategy, Component, input, output, signal } from "@angular/core";
@Component({
  selector: "ngxdocs-dialog",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />
    @if (open()) {
      <div role="dialog" aria-modal="true"><ng-content select="[dialog-content]" /></div>
    }`,
})
export class Dialog {
  readonly open = signal(false);
}
@Component({
  selector: "button[ngxdocsDialogTrigger]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />`,
})
export class DialogTrigger {
  readonly triggered = output<void>();
}
@Component({
  selector: "ngxdocs-dialog-content",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />`,
})
export class DialogContent {}
@Component({
  selector: "ngxdocs-dialog-title",
  changeDetection: ChangeDetectionStrategy.OnPush,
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
