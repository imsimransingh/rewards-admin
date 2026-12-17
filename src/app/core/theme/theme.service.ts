import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';

export type ThemePreference = 'dark' | 'light' | 'system';
export type ResolvedTheme = 'dark' | 'light';

const STORAGE_KEY = 'rewards-admin.theme';

/**
 * Owns the theme preference and stamps `data-theme` on the root element.
 * Light is the default (the canvas the product was designed in). The same storage key is read by the inline script in
 * index.html so the first paint already matches. See docs/DESIGN.md section 2.1.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly media = this.document.defaultView?.matchMedia?.('(prefers-color-scheme: dark)');

  readonly preference = signal<ThemePreference>(this.readStored());
  private readonly systemIsDark = signal<boolean>(this.media?.matches ?? false);

  readonly resolved = computed<ResolvedTheme>(() => {
    const pref = this.preference();
    if (pref === 'system') {
      return this.systemIsDark() ? 'dark' : 'light';
    }
    return pref;
  });

  constructor() {
    this.media?.addEventListener('change', (event) => this.systemIsDark.set(event.matches));

    effect(() => {
      this.document.documentElement.setAttribute('data-theme', this.resolved());
    });
  }

  set(preference: ThemePreference): void {
    this.preference.set(preference);
    try {
      localStorage.setItem(STORAGE_KEY, preference);
    } catch {
      /* storage unavailable; the choice lives for this session only */
    }
  }

  /** light → dark → system → light */
  cycle(): void {
    const order: ThemePreference[] = ['light', 'dark', 'system'];
    const next = order[(order.indexOf(this.preference()) + 1) % order.length];
    this.set(next);
  }

  private readStored(): ThemePreference {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'dark' || stored === 'light' || stored === 'system') {
        return stored;
      }
    } catch {
      /* fall through to the default */
    }
    return 'light';
  }
}
