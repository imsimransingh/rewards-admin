import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { label, toneFor, type PillTone } from '../../core/format/format';

/**
 * Status pill with a leading dot. Pass a domain status (`ACTIVE`, `REQUESTED`,
 * `HIGH`, …) and the tone follows DESIGN.md, or override with `tone` and
 * project your own text.
 */
@Component({
  selector: 'ra-pill',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'classes()' },
  template: `<ng-content>{{ text() }}</ng-content>`,
})
export class Pill {
  readonly status = input<string | null | undefined>(null);
  readonly tone = input<PillTone | null>(null);

  protected readonly classes = computed(
    () => `ra-pill ra-pill--${this.tone() ?? toneFor(this.status())}`,
  );
  protected readonly text = computed(() => label(this.status()));
}
