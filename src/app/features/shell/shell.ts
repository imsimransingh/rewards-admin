import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { catchError, of } from 'rxjs';

import { RewardsApi } from '../../core/api/rewards-api';
import { SessionService } from '../../core/auth/session.service';
import { label } from '../../core/format/format';
import { OverviewService } from '../../core/insights/overview.service';
import { PageTitleStrategy } from '../../core/page-title';
import { ThemeToggle } from '../../core/theme/theme-toggle';
import { Avatar, ConfirmHost, Icon, Toaster } from '../../shared/ui';
import { WorkspaceService } from './workspace.service';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  exact?: boolean;
  badge?: 'risk' | 'queue';
}

/**
 * Authenticated layout: charcoal sidebar with the lime brand tile, white header
 * with breadcrumb and search, paper content area. Matches the canvas shell.
 */
@Component({
  selector: 'app-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    FormsModule,
    Avatar,
    Icon,
    ThemeToggle,
    Toaster,
    ConfirmHost,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly session = inject(SessionService);
  protected readonly workspace = inject(WorkspaceService);
  protected readonly overview = inject(OverviewService);
  protected readonly pageTitle = inject(PageTitleStrategy);
  private readonly api = inject(RewardsApi);
  private readonly router = inject(Router);

  protected readonly label = label;
  protected search = '';
  protected readonly navOpen = signal(false);

  protected readonly items: NavItem[] = [
    { label: 'Overview', icon: 'layout-dashboard', route: '/', exact: true },
    { label: 'At-risk members', icon: 'shield-alert', route: '/at-risk', badge: 'risk' },
    { label: 'Members', icon: 'users', route: '/members' },
    { label: 'Points', icon: 'coins', route: '/points' },
    { label: 'Rewards', icon: 'gift', route: '/rewards', badge: 'queue' },
    { label: 'Offers', icon: 'send', route: '/offers' },
    { label: 'Settings', icon: 'settings', route: '/settings' },
  ];

  protected readonly locations = toSignal(this.api.listLocations().pipe(catchError(() => of([]))), {
    initialValue: [],
  });

  protected readonly locationName = computed(() => {
    const id = this.workspace.locationId();
    return this.locations().find((l) => l.id === id)?.name ?? 'All locations';
  });

  protected readonly highRisk = computed(
    () => [...this.overview.risk().values()].filter((r) => r.level === 'HIGH').length,
  );

  protected readonly queueCount = computed(() => this.overview.queue().length);

  protected readonly canSwitchOrg = computed(() => this.session.organisations().length > 1);

  constructor() {
    effect(() => {
      // Load (and reload on organisation change) the shared snapshot.
      this.session.organisationId();
      untracked(() => {
        this.overview.reset();
        this.overview.refresh();
      });
    });
  }

  protected submitSearch(): void {
    const q = this.search.trim();
    void this.router.navigate(['/members'], { queryParams: q ? { q } : {} });
    this.navOpen.set(false);
  }

  protected async switchOrg(id: string): Promise<void> {
    if (id && id !== this.session.organisationId()) {
      await this.session.switchOrganisation(id);
      await this.router.navigateByUrl('/');
    }
  }

  protected signOut(): void {
    this.session.clear();
    this.overview.reset();
    void this.router.navigate(['/login']);
  }
}
