import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Icon } from './icon';

/**
 * KPI card: label, headline number, then a delta line ("+6 vs last week · 12 high").
 * Project the number as content; `delta` and `sub` are text.
 */
@Component({
  selector: 'ra-kpi',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: { class: 'ra-card' },
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 18px 20px;
      min-width: 0;
    }
    .label {
      font-size: 13px;
      font-weight: 600;
      color: var(--ra-text-tertiary);
    }
    .value {
      font-family: var(--ra-font-display);
      font-size: 32px;
      font-weight: 600;
      line-height: 1.05;
      letter-spacing: -0.02em;
      color: var(--ra-text-primary);
      font-variant-numeric: tabular-nums;
    }
    .delta {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12.5px;
      font-weight: 600;
      color: var(--ra-text-tertiary);
      min-height: 18px;
    }
    .delta--up {
      color: var(--ra-success);
    }
    .delta--down {
      color: var(--ra-danger);
    }
    .sub {
      color: var(--ra-text-tertiary);
      font-weight: 500;
    }
    .skeleton {
      height: 34px;
      width: 50%;
    }
  `,
  template: `
    <span class="label">{{ label() }}</span>
    @if (loading()) {
      <span class="ra-skeleton skeleton"></span>
    } @else {
      <span class="value"><ng-content /></span>
    }
    <span class="delta" [class.delta--up]="tone() === 'up'" [class.delta--down]="tone() === 'down'">
      @if (tone() === 'up') {
        <ra-icon name="trending-up" [size]="14" />
      } @else if (tone() === 'down') {
        <ra-icon name="trending-down" [size]="14" />
      }
      @if (delta()) {
        <span>{{ delta() }}</span>
      }
      @if (sub()) {
        <span class="sub">{{ delta() ? '· ' : '' }}{{ sub() }}</span>
      }
    </span>
  `,
})
export class Kpi {
  readonly label = input.required<string>();
  readonly delta = input<string | null>(null);
  readonly sub = input<string | null>(null);
  readonly tone = input<'up' | 'down' | 'neutral'>('neutral');
  readonly loading = input<boolean>(false);
}
