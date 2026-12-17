import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injectable,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';

import { Button } from './button';

export interface ConfirmOptions {
  title: string;
  body: string;
  confirmLabel: string;
  destructive?: boolean;
}

interface Pending extends ConfirmOptions {
  resolve: (ok: boolean) => void;
}

/**
 * Confirmation dialog for irreversible actions. Title states the outcome, body
 * says what changes and what does not. Usage: `if (await confirm.ask({...}))`.
 */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly pending = signal<Pending | null>(null);

  ask(options: ConfirmOptions): Promise<boolean> {
    return new Promise((resolve) => this.pending.set({ ...options, resolve }));
  }

  settle(ok: boolean): void {
    const pending = this.pending();
    this.pending.set(null);
    pending?.resolve(ok);
  }
}

@Component({
  selector: 'ra-confirm-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button],
  styles: `
    dialog {
      width: 440px;
      max-width: calc(100vw - 32px);
      padding: 0;
      border: 1px solid var(--ra-border-subtle);
      border-radius: var(--ra-radius-card);
      background: var(--ra-bg-surface);
      color: var(--ra-text-primary);
      box-shadow: var(--ra-shadow-popover);
    }
    .body {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 22px 22px 16px;
    }
    h2 {
      font-family: var(--ra-font-display);
      font-size: 18px;
      font-weight: 600;
      letter-spacing: -0.01em;
    }
    p {
      font-size: 13.5px;
      color: var(--ra-text-secondary);
      line-height: 1.5;
    }
    .actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      padding: 0 22px 22px;
    }
  `,
  template: `
    @if (confirm.pending(); as p) {
      <dialog
        #dialog
        aria-labelledby="ra-confirm-title"
        (close)="confirm.settle(false)"
        (cancel)="onCancel($event)"
      >
        <div class="body">
          <h2 id="ra-confirm-title">{{ p.title }}</h2>
          <p>{{ p.body }}</p>
        </div>
        <div class="actions">
          <button type="button" raButton variant="secondary" (click)="confirm.settle(false)">
            Cancel
          </button>
          <button
            type="button"
            raButton
            [variant]="p.destructive ? 'destructive' : 'primary'"
            (click)="confirm.settle(true)"
          >
            {{ p.confirmLabel }}
          </button>
        </div>
      </dialog>
    }
  `,
})
export class ConfirmHost {
  protected readonly confirm = inject(ConfirmService);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const el = this.dialog()?.nativeElement;
      if (this.confirm.pending() && el && !el.open) {
        el.showModal();
      }
    });
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    this.confirm.settle(false);
  }
}
