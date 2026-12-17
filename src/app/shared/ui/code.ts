import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';

import { ToastService } from './toast';
import { Icon } from './icon';

/** Redemption codes and ids: mono, copyable. `chip` renders the chip variant. */
@Component({
  selector: 'ra-code',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  styles: `
    :host {
      display: inline-flex;
    }
    button {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-family: var(--ra-font-mono);
      font-size: 12.5px;
      font-weight: 500;
      color: var(--ra-text-primary);
      border-radius: 6px;
    }
    button.chip {
      padding: 3px 9px;
      background: var(--ra-bg-soft);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    ra-icon {
      color: var(--ra-text-tertiary);
      opacity: 0;
      transition: opacity var(--ra-motion-fast);
    }
    button:hover ra-icon,
    button:focus-visible ra-icon {
      opacity: 1;
    }
  `,
  template: `
    <button
      type="button"
      [class.chip]="chip()"
      [attr.aria-label]="'Copy ' + value()"
      (click)="copy()"
    >
      <span>{{ value() }}</span>
      <ra-icon name="copy" [size]="12" />
    </button>
  `,
})
export class Code {
  private readonly toast = inject(ToastService);

  readonly value = input.required<string>();
  readonly chip = input<boolean>(false);

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.value());
      this.toast.show('Copied');
    } catch {
      this.toast.show('Could not copy', 'error');
    }
  }
}
