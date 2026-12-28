import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { EmptyCard } from '../../layout/empty-card';
import { MessageBoard } from '../../layout/message-board';
import { TitleBar } from '../../layout/title-bar';

// Home and Checks. Their name comes from the route.
@Component({
  selector: 'app-empty-page',
  imports: [EmptyCard, MessageBoard, TitleBar],
  template: `
    <app-title-bar [heading]="name" />
    <div class="columns">
      <app-empty-card />
      <app-message-board />
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
    }

    .columns {
      display: flex;
      flex: 1;
      min-height: 0;
      margin-top: 35px;
    }
  `,
})
export class EmptyPage {
  protected readonly name: string = inject(ActivatedRoute).snapshot.data['name'];
}
