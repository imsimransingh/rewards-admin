import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** One h1 and a one-line purpose per page, actions on the right. */
@Component({
  selector: 'ra-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ra-page-head' },
  styles: `
    h1 {
      font-family: var(--ra-font-display);
      font-size: 26px;
      font-weight: 600;
      letter-spacing: -0.02em;
      line-height: 1.2;
    }
  `,
  template: `
    <div class="ra-page-head__text">
      <h1>{{ title() }}</h1>
      @if (purpose()) {
        <span class="ra-page-head__sub">{{ purpose() }}</span>
      }
    </div>
    <div class="ra-page-head__actions"><ng-content /></div>
  `,
})
export class PageHeader {
  readonly title = input.required<string>();
  readonly purpose = input<string | null>(null);
}
