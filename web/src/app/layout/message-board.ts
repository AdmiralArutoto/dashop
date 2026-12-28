import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Board } from '../core/board';
import { Icon } from './icon';

// The panel on the right of every page after login. It shows what the system did.
@Component({
  selector: 'app-message-board',
  imports: [DatePipe, Icon],
  template: `
    @if (board.visible()) {
      <section class="card" aria-labelledby="board-heading">
        <div class="top">
          <h2 id="board-heading">Message board</h2>
          <button type="button" aria-label="Hide board" (click)="board.visible.set(false)">
            <app-icon name="close" [size]="20" />
          </button>
        </div>

        <div class="tabs">
          <button
            type="button"
            class="tab"
            [attr.aria-pressed]="tab() === 'messages'"
            (click)="tab.set('messages')"
          >
            Messages
          </button>
          <button
            type="button"
            class="tab"
            [attr.aria-pressed]="tab() === 'advanced'"
            (click)="tab.set('advanced')"
          >
            Advanced
          </button>
        </div>

        @if (tab() === 'messages') {
          @if (board.loadFailed()) {
            <p class="failure" role="alert">The messages can't be loaded right now.</p>
          }

          <!-- A "log" is read out by a screen reader whenever something is added. -->
          <div class="messages" role="log" tabindex="0" aria-label="System messages">
            @if (board.messages(); as messages) {
              <ul>
                @for (message of messages; track message.id) {
                  <li [class]="message.kind">
                    <span class="tile"><app-icon [name]="icons[message.kind]" [size]="20" /></span>
                    <span dir="auto">{{ message.text }}</span>
                    <time [attr.datetime]="message.createdAt">
                      {{ message.createdAt | date: 'HH:mm' }}
                    </time>
                  </li>
                } @empty {
                  <li>There are no messages yet</li>
                }
              </ul>
            } @else if (!board.loadFailed()) {
              <p>Loading…</p>
            }
          </div>
        } @else {
          <p>This tab is empty for now</p>
        }
      </section>
    }
  `,
  styles: `
    /* Not a box of its own. So nothing is left of it when the board is hidden. */
    :host {
      display: contents;
    }

    section {
      display: flex;
      flex: none;
      flex-direction: column;
      gap: 24px;
      width: var(--message-board-width);
      margin-left: 16px;
      padding: 24px 0;
    }

    .top,
    .tabs,
    section > p {
      margin: 0 20px;
    }

    .top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 21px;
    }

    .top button {
      display: grid;
      padding: 0;
    }

    .tabs {
      padding-bottom: 24px;
      border-bottom: var(--border-divider);
    }

    .tab:first-child {
      padding: 0 21px;
    }

    /* Up to the edge of the card, so that the scroll bar doesn't touch the times. */
    .messages {
      flex: 1 1 0;
      padding: 0 20px;
      overflow: auto;
      scrollbar-width: thin;
    }

    ul {
      display: grid;
      gap: 20px;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 42px;
      overflow-wrap: anywhere;
    }

    .tile {
      display: grid;
      flex: none;
      place-items: center;
      width: 42px;
      height: 42px;
      border-radius: var(--radius-tile);
      background: var(--color-success-soft);
      color: var(--color-success);
    }

    .Error .tile {
      background: var(--color-danger-soft);
      color: var(--color-danger);
    }

    time {
      flex: none;
      margin-left: auto;
      font: var(--font-message-time);
    }
  `,
})
export class MessageBoard {
  protected readonly board = inject(Board);
  protected readonly tab = signal<'messages' | 'advanced'>('messages');
  protected readonly icons = { Released: 'laptop', Success: 'check-circle', Error: 'warning' };
}
