import { TestBed } from '@angular/core/testing';

import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('defaults to light and stamps the root element', () => {
    const theme = TestBed.inject(ThemeService);
    TestBed.tick();
    expect(theme.preference()).toBe('light');
    expect(theme.resolved()).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('cycles light → dark → system → light and persists the choice', () => {
    const theme = TestBed.inject(ThemeService);
    theme.cycle();
    expect(theme.preference()).toBe('dark');
    expect(localStorage.getItem('rewards-admin.theme')).toBe('dark');
    TestBed.tick();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    theme.cycle();
    expect(theme.preference()).toBe('system');
    theme.cycle();
    expect(theme.preference()).toBe('light');
  });

  it('reads a stored preference on start-up', () => {
    localStorage.setItem('rewards-admin.theme', 'dark');
    const theme = TestBed.inject(ThemeService);
    expect(theme.preference()).toBe('dark');
  });
});
