import { Component, input } from '@angular/core';

// Shows an icon from public/icons in the colour of the text around it. An <img> would always be black.
@Component({
  selector: 'app-icon',
  template: '',
  styles: `
    :host {
      display: inline-block;
      flex: none;
      background: currentColor;
      mask: center / contain no-repeat;
    }
  `,
  host: {
    'aria-hidden': 'true',
    '[style.mask-image]': '"url(/icons/" + name() + ".svg)"',
    '[style.width.px]': 'size()',
    '[style.height.px]': 'size()',
  },
})
export class Icon {
  readonly name = input.required<string>();
  readonly size = input(18);
}
