import { Component } from '@angular/core';

// Stands in for a page that is in the design, but has no content yet.
@Component({
  selector: 'app-empty-card',
  template: '<p>This page is empty for now</p>',
  styles: `
    :host {
      display: block;
      flex: 1;
      height: 100%;
      padding: 24px 20px;
    }
  `,
  host: { class: 'card' },
})
export class EmptyCard {}
