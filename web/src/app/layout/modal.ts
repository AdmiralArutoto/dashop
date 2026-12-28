import { Component, ElementRef, afterNextRender, input, output, viewChild } from '@angular/core';

// A pop-up with a dark layer behind it. It opens as soon as it is on the page.
// The browser's own <dialog> keeps the keyboard inside, closes on Escape,
// and gives the focus back to the button that opened it.
@Component({
  selector: 'app-modal',
  template: `
    <dialog
      #dialog
      [attr.aria-label]="label()"
      [attr.closedby]="busy() ? 'none' : null"
      (close)="closed.emit()"
    >
      <ng-content />
    </dialog>
  `,
  styles: `
    /* No box of its own, because the X button of a form hangs over the corner of the white box. */
    dialog {
      max-width: none;
      max-height: none;
      padding: 0;
      border: 0;
      background: none;
      color: inherit;
      overflow: visible;
    }

    dialog::backdrop {
      background: var(--color-overlay);
    }
  `,
})
export class Modal {
  readonly label = input.required<string>();
  // While something is being saved, Escape must not close it.
  readonly busy = input(false);
  readonly closed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  close() {
    this.dialog().nativeElement.close();
  }
}
