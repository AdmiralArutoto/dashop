import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from './icon';

// The title of a page and its breadcrumb, such as "Home / Admin settings / Users".
// A page can put its own controls on the right.
@Component({
  selector: 'app-title-bar',
  imports: [Icon, RouterLink],
  template: `
    <h1>{{ heading() }}</h1>
    <nav aria-label="Breadcrumb">
      <ol>
        <li>
          <a routerLink="/home" aria-label="Home"><app-icon name="home" [size]="14" /></a>
        </li>
        @if (page()) {
          <!-- A dot is the address that this title bar belongs to, such as /settings. -->
          <li>
            <a routerLink=".">{{ heading() }}</a>
          </li>
        }
        <li aria-current="page">{{ page() || heading() }}</li>
      </ol>
    </nav>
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

    ol,
    li {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 0;
      padding: 0;
    }

    /* The empty text after the second slash is for screen readers, so they don't read the slash. */
    li + li::before {
      content: '/' / '';
    }

    a {
      color: var(--color-primary);
      text-decoration: none;
    }

    a:hover {
      text-decoration: underline;
    }

    /* A small icon that is easy to hit. The margin takes back the space of the padding. */
    a:has(app-icon) {
      display: grid;
      margin: -5px;
      padding: 5px;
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
  // The open page, if the heading stands for several pages
  readonly page = input('');
}
