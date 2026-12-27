import { NgOptimizedImage } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormField, FormRoot, email, form, required } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { Session } from '../../core/session';

@Component({
  selector: 'app-login',
  imports: [FormField, FormRoot, NgOptimizedImage],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly session = inject(Session);
  private readonly router = inject(Router);

  protected readonly loginForm = form(
    signal({ email: '', password: '' }),
    (path) => {
      required(path.email, { message: 'Enter your email address' });
      email(path.email, { message: 'Enter a valid email address' });
      required(path.password, { message: 'Enter your password' });
    },
    {
      submission: {
        action: () => this.logIn(),
        onInvalid: (fields) => fields().errorSummary()[0].fieldTree().focusBoundControl(),
      },
    },
  );

  // Runs only when every field is valid. What it returns becomes an error of the whole form.
  private async logIn() {
    const { email, password } = this.loginForm().value();
    try {
      await this.session.logIn(email, password);
    } catch (error) {
      this.loginForm.password().focusBoundControl();
      const wrongDetails = error instanceof HttpErrorResponse && error.status === 401;
      return {
        kind: 'login',
        message: wrongDetails
          ? 'Wrong email or password'
          : "DASHOP can't be reached right now. Try again in a moment.",
      };
    }
    await this.router.navigateByUrl('/');
    return undefined;
  }
}
