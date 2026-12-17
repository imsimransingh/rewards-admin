import { Injectable, signal } from '@angular/core';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

/**
 * Sets the browser title and exposes the current page name to the shell header.
 */
@Injectable({ providedIn: 'root' })
export class PageTitleStrategy extends TitleStrategy {
  readonly current = signal<string>('');

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const title = this.buildTitle(snapshot) ?? '';
    this.current.set(title);
    document.title = title ? `${title} · Rewards Admin` : 'Rewards Admin';
  }
}
