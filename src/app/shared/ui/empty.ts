import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Icon } from './icon';

/** Empty state for a region. Put an action in the slot. */
@Component({
  selector: 'ra-empty',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 36px 20px;
      text-align: center;
    }
    .tile {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      border-radius: 12px;
      background: var(--ra-bg-soft);
      color: var(--ra-text-tertiary);
      margin-bottom: 4px;
    }
    .title {
      font-size: 13.5px;
      font-weight: 700;
    }
    .body {
      font-size: 12.5px;
      color: var(--ra-text-tertiary);
      max-width: 340px;
    }
    .action {
      margin-top: 6px;
    }
  `,
  template: `
    <span class="tile"><ra-icon [name]="icon()" [size]="18" /></span>
    <span class="title">{{ title() }}</span>
    @if (body()) {
      <span class="body">{{ body() }}</span>
    }
    <span class="action"><ng-content /></span>
  `,
})
export class Empty {
  readonly icon = input<string>('inbox');
  readonly title = input.required<string>();
  readonly body = input<string | null>(null);
}
