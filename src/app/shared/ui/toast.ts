import { ChangeDetectionStrategy, Component, Injectable, inject, signal } from '@angular/core';

export interface Toast {
  id: number;
  text: string;
  kind: 'info' | 'error';
  undo?: () => void;
}

/** Bottom-left toasts, 4 seconds, one line. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private nextId = 1;

  show(text: string, kind: 'info' | 'error' = 'info', undo?: () => void): void {
    const toast: Toast = { id: this.nextId++, text, kind, undo };
    this.toasts.update((list) => [...list, toast]);
    setTimeout(() => this.dismiss(toast.id), undo ? 6000 : 4000);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
}

@Component({
  selector: 'ra-toaster',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      position: fixed;
      left: 20px;
      bottom: 20px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      z-index: 1000;
    }
    .toast {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 240px;
      max-width: 420px;
      padding: 10px 14px;
      border-radius: 10px;
      background: var(--ra-bg-panel);
      color: #ffffff;
      box-shadow: var(--ra-shadow-popover);
      font-size: 13px;
      font-weight: 600;
    }
    .toast--error {
      background: var(--ra-danger);
    }
    .undo {
      margin-left: auto;
      color: var(--ra-lime);
      font-weight: 700;
    }
  `,
  template: `
    <div aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class.toast--error]="t.kind === 'error'">
          <span>{{ t.text }}</span>
          @if (t.undo) {
            <button type="button" class="undo" (click)="undo(t)">Undo</button>
          }
        </div>
      }
    </div>
  `,
})
export class Toaster {
  protected readonly toast = inject(ToastService);

  protected undo(t: Toast): void {
    t.undo?.();
    this.toast.dismiss(t.id);
  }
}
