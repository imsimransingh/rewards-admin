import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { environment } from '../../../environments/environment';
import { SessionService } from '../../core/auth/session.service';
import { HealthService } from '../../core/services/health.service';
import { ThemeToggle } from '../../core/theme/theme-toggle';
import { Avatar, Button, Icon } from '../../shared/ui';

interface Persona {
  name: string;
  email: string;
  role: string;
  note: string;
}

/**
 * Development sign-in. Mints a token from the API's dev issuer for a seeded
 * persona (or any email). Production will use Stack Auth instead; only
 * SessionService.signInDev changes.
 */
@Component({
  selector: 'app-login',
  imports: [FormsModule, Avatar, Button, Icon, ThemeToggle],
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class Login {
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly health = inject(HealthService);

  protected readonly apiBaseUrl = environment.apiBaseUrl;
  protected readonly apiState = signal<'checking' | 'online' | 'offline'>('checking');
  protected readonly busy = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly expired = this.route.snapshot.queryParamMap.get('reason') === 'expired';
  protected email = '';

  protected readonly personas: Persona[] = [
    {
      name: 'Dana Owner',
      email: 'owner@demo-fitness.local',
      role: 'Owner',
      note: 'Demo Fitness · every location',
    },
    {
      name: 'Morgan Manager',
      email: 'manager@demo-fitness.local',
      role: 'Manager',
      note: 'Demo Fitness · Parramatta only',
    },
    {
      name: 'Riley Frontdesk',
      email: 'frontdesk@demo-fitness.local',
      role: 'Staff',
      note: 'Demo Fitness · Sydney CBD and Parramatta',
    },
    {
      name: 'Platform admin',
      email: 'admin@rewards.local',
      role: 'Platform admin',
      note: 'Every organisation',
    },
  ];

  constructor() {
    this.health.getHealth().subscribe({
      next: () => this.apiState.set('online'),
      error: () => this.apiState.set('offline'),
    });
  }

  protected async signIn(email: string): Promise<void> {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || this.busy()) return;
    this.busy.set(trimmed);
    this.error.set(null);
    try {
      await this.session.signInDev(trimmed);
      const next = this.route.snapshot.queryParamMap.get('next');
      await this.router.navigateByUrl(next && next !== '/login' ? next : '/');
    } catch (err) {
      this.error.set(describe(err));
    } finally {
      this.busy.set(null);
    }
  }
}

function describe(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'The API is not reachable. Start rewards-api and try again.';
    if (err.status === 404) return 'Development tokens are disabled on this API (AUTH_DEV_TOKENS).';
    const message = (err.error as { message?: string | string[] } | null)?.message;
    return Array.isArray(message) ? message.join(', ') : (message ?? err.message);
  }
  return err instanceof Error ? err.message : 'Sign-in failed';
}
