import { Component } from '@angular/core';
import { TitleBar } from '../../layout/title-bar';

// The lists come in task 11.
@Component({
  selector: 'app-stations',
  imports: [TitleBar],
  template: '<app-title-bar heading="Stations" />',
})
export class Stations {}
