import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, validate } from '@angular/forms/signals';
import { Notification, NotificationsApi, Severity } from '../../core/notifications-api';

const EMPTY = { title: '', body: '', severity: 'Info' as Severity };

// The same rules as in the API. Angular's own maxLength() would also limit the field itself,
// and the browser then cuts off pasted text without saying so.
function checkText(text: string, limit: number, blankMessage: string) {
  if (!text.trim()) {
    return { kind: 'blank', message: blankMessage };
  }
  return text.length > limit
    ? { kind: 'tooLong', message: `Use up to ${limit} characters. This text has ${text.length}` }
    : null;
}

@Component({
  selector: 'app-notifications',
  imports: [DatePipe, FormField, FormRoot],
  templateUrl: './notifications.html',
  styleUrl: './notifications.css',
})
export class Notifications {
  private readonly api = inject(NotificationsApi);

  // How the last "Send" ended. Not an error of the form: that would block the next try.
  protected readonly result = signal<'sent' | 'failed' | null>(null);

  protected readonly notificationForm = form(
    signal(EMPTY),
    (path) => {
      validate(path.title, ({ value }) => checkText(value(), 100, 'Enter a title'));
      validate(path.body, ({ value }) => checkText(value(), 1000, 'Enter the content'));
    },
    {
      submission: {
        action: () => this.send(),
        onInvalid: (fields) => fields().errorSummary()[0].fieldTree().focusBoundControl(),
      },
    },
  );

  // null until "Show messages" was pressed. Only that button loads the table.
  protected readonly latest = signal<Notification[] | null>(null);
  protected readonly loading = signal(false);
  protected readonly loadFailed = signal(false);

  // Runs only when every field is valid. If sending fails, the text stays in the form.
  private async send() {
    this.result.set(null);
    try {
      await this.api.send(this.notificationForm().value());
      this.notificationForm().reset(EMPTY);
      this.result.set('sent');
    } catch {
      this.result.set('failed');
    }
  }

  protected async showLatest() {
    if (this.loading()) {
      return;
    }
    this.loading.set(true);
    this.loadFailed.set(false);
    try {
      this.latest.set(await this.api.getLatest());
    } catch {
      this.loadFailed.set(true);
    } finally {
      this.loading.set(false);
    }
  }
}
