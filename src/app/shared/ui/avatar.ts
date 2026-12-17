import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { initials, pastelIndex } from '../../core/format/format';

/** Initials avatar on a pastel disc, colour picked by name so it is stable. */
@Component({
  selector: 'ra-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.width.px]': 'size()',
    '[style.height.px]': 'size()',
    '[style.font-size.px]': 'fontSize()',
    '[style.background]': 'background()',
    '[attr.aria-label]': 'name()',
    role: 'img',
  },
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: none;
      border-radius: 50%;
      color: var(--ra-on-pastel);
      font-family: var(--ra-font-display);
      font-weight: 600;
    }
  `,
  template: `{{ text() }}`,
})
export class Avatar {
  readonly name = input<string | null | undefined>('');
  readonly size = input<number>(34);

  protected readonly text = computed(() => initials(this.name()));
  protected readonly fontSize = computed(() => Math.round(this.size() * 0.36));
  protected readonly background = computed(() => `var(--ra-pastel-${pastelIndex(this.name())})`);
}
