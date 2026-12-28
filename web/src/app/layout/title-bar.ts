import { Component, input } from '@angular/core';
import { Icon } from './icon';

// The title of a page and its breadcrumb. The home icon does nothing, because there is no Home page.
// A page can put its own controls on the right.
@Component({
  selector: 'app-title-bar',
  imports: [Icon],
  template: `
    <h1>{{ heading() }}</h1>
    <app-icon name="home" [size]="14" />
    <span aria-hidden="true">/</span>
    <span aria-hidden="true">{{ heading() }}</span>
    <div class="controls"><ng-content /></div>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 12px;
      height: 38px;
    }

    h1 {
      padding-right: 14px;
      border-right: var(--border-divider);
      font: var(--font-page-title);
    }

    app-icon {
      color: var(--color-primary);
    }

    .controls {
      display: flex;
      align-self: flex-start;
      gap: 16px;
      margin: -4px 0 0 auto;
    }
  `,
})
export class TitleBar {
  readonly heading = input.required<string>();
}
