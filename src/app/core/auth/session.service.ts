import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../../environments/environment';
import type { AuthMe, Organisation, StaffRole } from '../api/models';

const TOKEN_KEY = 'rewards-admin.token';
const ORG_KEY = 'rewards-admin.organisationId';

const ROLE_RANK: Record<StaffRole, number> = { OWNER: 4, ADMIN: 3, MANAGER: 2, STAFF: 1 };

/**
 * Who is signed in and which organisation the admin is operating on.
 *
 * Sign-in today uses the API's development token issuer (POST /dev/token),
 * which only exists while AUTH_DEV_TOKENS=true. Production sign-in through
 * Stack Auth will replace `signInDev` and keep everything else.
 */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  readonly token = signal<string | null>(read(TOKEN_KEY));
  readonly me = signal<AuthMe | null>(null);
  readonly organisation = signal<Organisation | null>(null);
  readonly restoring = signal(true);

  readonly isSignedIn = computed(() => this.me() !== null && this.organisation() !== null);
  readonly user = computed(() => this.me()?.user ?? null);
  readonly organisationId = computed(() => this.organisation()?.id ?? null);
  readonly timezone = computed(() => this.organisation()?.timezone ?? 'UTC');
  readonly role = computed<StaffRole | null>(() => this.organisation()?.access.staffRole ?? null);
  readonly isPlatformAdmin = computed(() => this.user()?.isPlatformAdmin ?? false);

  /** Organisations the user has a staff role in (platform admins see them via /organisations). */
  readonly organisations = computed(() => this.me()?.staff.map((s) => s.organisation) ?? []);

  hasRole(min: StaffRole): boolean {
    if (this.isPlatformAdmin()) return true;
    const role = this.role();
    return role !== null && ROLE_RANK[role] >= ROLE_RANK[min];
  }

  /** Called once at start-up: revalidates a stored token or clears it. */
  async restore(): Promise<void> {
    const token = this.token();
    if (!token) {
      this.restoring.set(false);
      return;
    }
    try {
      await this.loadIdentity(read(ORG_KEY));
    } catch {
      this.clear();
    } finally {
      this.restoring.set(false);
    }
  }

  async signInDev(email: string): Promise<void> {
    const { token } = await firstValueFrom(
      this.http.post<{ token: string }>(`${this.base}/dev/token`, { email }),
    );
    this.token.set(token);
    write(TOKEN_KEY, token);
    try {
      await this.loadIdentity(null);
    } catch (error) {
      this.clear();
      throw error;
    }
  }

  async switchOrganisation(organisationId: string): Promise<void> {
    const organisation = await firstValueFrom(
      this.http.get<Organisation>(`${this.base}/organisations/${organisationId}`),
    );
    this.organisation.set(organisation);
    write(ORG_KEY, organisationId);
  }

  clear(): void {
    this.token.set(null);
    this.me.set(null);
    this.organisation.set(null);
    write(TOKEN_KEY, null);
    write(ORG_KEY, null);
  }

  private async loadIdentity(preferredOrgId: string | null): Promise<void> {
    const me = await firstValueFrom(this.http.get<AuthMe>(`${this.base}/auth/me`));
    this.me.set(me);

    const staffOrgs = me.staff.map((s) => s.organisation);
    let orgId =
      preferredOrgId && staffOrgs.some((o) => o.id === preferredOrgId)
        ? preferredOrgId
        : (staffOrgs[0]?.id ?? null);

    if (!orgId && me.user.isPlatformAdmin) {
      const all = await firstValueFrom(
        this.http.get<{ id: string }[]>(`${this.base}/organisations`),
      );
      orgId =
        preferredOrgId && all.some((o) => o.id === preferredOrgId)
          ? preferredOrgId
          : (all[0]?.id ?? null);
    }
    if (!orgId) {
      throw new Error('This account has no staff role in any organisation');
    }
    await this.switchOrganisation(orgId);
  }
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
  } catch {
    /* storage unavailable */
  }
}
