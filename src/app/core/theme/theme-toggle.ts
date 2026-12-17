import { Component, computed, inject } from '@angular/core';

import { Icon } from '../../shared/ui/icon';
import { ThemeService } from './theme.service';

/** Header control that cycles dark → light → system. */
@Component({
  selector: 'ra-theme-toggle',
  imports: [Icon],
  template: `
    <button
      type="button"
      class="ra-btn ra-btn--secondary ra-btn--icon"
      [attr.aria-label]="label()"
      [title]="label()"
      (click)="theme.cycle()"
    >
      <ra-icon [name]="icon()" [size]="16" />
    </button>
  `,
})
export class ThemeToggle {
  protected readonly theme = inject(ThemeService);

  protected readonly icon = computed(() => {
    switch (this.theme.preference()) {
      case 'dark':
        return 'moon';
      case 'system':
        return 'monitor';
      default:
        return 'sun';
    }
  });

  protected readonly label = computed(() => {
    const pref = this.theme.preference();
    const resolved = this.theme.resolved();
    return pref === 'system'
      ? `Theme: system (${resolved}). Switch to light`
      : `Theme: ${pref}. Switch to ${pref === 'light' ? 'dark' : 'system'}`;
  });
}
