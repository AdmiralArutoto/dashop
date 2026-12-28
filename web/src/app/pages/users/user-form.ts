import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, linkedSignal, output, signal, viewChild } from '@angular/core';
import {
  FormField,
  FormRoot,
  ValidationError,
  disabled,
  email,
  form,
  required,
  validate,
} from '@angular/forms/signals';
import { checkText } from '../../core/check-text';
import { Session, User } from '../../core/session';
import { UsersApi, whyRefused } from '../../core/users-api';
import { Icon } from '../../layout/icon';
import { Modal } from '../../layout/modal';

// The pop-up for adding a user, and for editing one.
@Component({
  selector: 'app-user-form',
  imports: [FormField, FormRoot, Icon, Modal],
  templateUrl: './user-form.html',
  styleUrl: './user-form.css',
})
export class UserForm {
  private readonly api = inject(UsersApi);
  private readonly session = inject(Session);
  private readonly modal = viewChild.required(Modal);

  // The user to edit, or null for a new one
  readonly user = input.required<User | null>();
  readonly closed = output<void>();

  protected readonly fields = [
    { name: 'userName', label: 'User name', type: 'text' },
    { name: 'firstName', label: 'First name', type: 'text' },
    { name: 'lastName', label: 'Last name', type: 'text' },
    { name: 'email', label: 'Email address', type: 'email' },
  ] as const;

  // Why the last try failed. Not an error of the form: that would block the next try.
  protected readonly failure = signal('');

  protected readonly userForm = form(
    linkedSignal(() => ({
      userName: this.user()?.userName ?? '',
      firstName: this.user()?.firstName ?? '',
      lastName: this.user()?.lastName ?? '',
      email: this.user()?.email ?? '',
      role: this.user()?.role ?? 'User',
      password: '',
    })),
    (path) => {
      validate(path.userName, ({ value }) => checkText(value().trim(), 50, 'Enter a user name'));
      validate(path.firstName, ({ value }) => checkText(value().trim(), 50, 'Enter a first name'));
      validate(path.lastName, ({ value }) => checkText(value().trim(), 50, 'Enter a last name'));
      required(path.email, { message: 'Enter an email address' });
      email(path.email, { message: 'Enter a valid email address' });
      validate(path.password, ({ value }) =>
        this.user() || (value().length >= 8 && value().trim())
          ? null
          : { kind: 'tooShort', message: 'Use at least 8 characters' },
      );
      // Nobody can take away their own Admin role.
      disabled(path.role, { when: () => this.user()?.id === this.session.user()?.id });
    },
    {
      submission: {
        action: () => this.save(),
        onInvalid: (fields) => fields().errorSummary()[0].fieldTree().focusBoundControl(),
      },
    },
  );

  // Runs only when every field is valid. Returns the errors that the API found in single fields.
  private async save(): Promise<ValidationError.WithFieldTree[]> {
    this.failure.set('');
    const { password, ...fields } = this.userForm().value();
    const user = this.user();
    try {
      await (user ? this.api.update(user.id, fields) : this.api.add({ ...fields, password }));
    } catch (error) {
      const errors = this.fieldErrors(error);
      if (errors.length) {
        errors[0].fieldTree().focusBoundControl();
      } else {
        this.failure.set(whyRefused(error) ?? 'Saving failed. Try again in a moment.');
      }
      return errors;
    }
    this.modal().close();
    return [];
  }

  // For example a user name that is already taken, in the order of the fields on screen.
  private fieldErrors(error: unknown): ValidationError.WithFieldTree[] {
    if (!(error instanceof HttpErrorResponse) || error.status !== 400) {
      return [];
    }
    const errors = Object.entries<string[]>(error.error.errors);
    return this.fields.flatMap(({ name }) => {
      // The API writes "UserName", so the names are compared without case.
      const found = errors.find(([key]) => key.toLowerCase() === name.toLowerCase());
      return found
        ? [{ kind: 'refused', message: found[1][0], fieldTree: this.userForm[name] }]
        : [];
    });
  }
}
