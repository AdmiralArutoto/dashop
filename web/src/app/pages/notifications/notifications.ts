import { Component } from '@angular/core';
import { TitleBar } from '../../layout/title-bar';

// The settings menu, the form and the table come in task 7.
@Component({
  selector: 'app-notifications',
  imports: [TitleBar],
  template: '<app-title-bar heading="Admin settings" />',
})
export class Notifications {}
