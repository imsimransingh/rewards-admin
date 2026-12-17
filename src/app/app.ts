import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Root: the sign-in page and the authenticated shell are both routed children. */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `<router-outlet />`,
})
export class App {}
