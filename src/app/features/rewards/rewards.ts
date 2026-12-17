import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';

import type { Redemption, Reward, RewardStatus } from '../../core/api/models';
import { RewardsApi } from '../../core/api/rewards-api';
import { SessionService } from '../../core/auth/session.service';
import { PointsPipe, RelativeTimePipe, TenantDatePipe, memberName } from '../../core/format/format';
import { OverviewService } from '../../core/insights/overview.service';
import {
  Avatar,
  Button,
  ConfirmService,
  Empty,
  Icon,
  PageHeader,
  ToastService,
} from '../../shared/ui';
import { WorkspaceService } from '../shell/workspace.service';

const ICONS = ['gift', 'ticket', 'award', 'star', 'coins', 'sparkles'];

/** Rewards: the catalogue with on/off switches, approvals for staff-fulfilled redemptions, most redeemed. */
@Component({
  selector: 'app-rewards',
  imports: [Avatar, Button, Empty, Icon, PageHeader, PointsPipe, RelativeTimePipe, TenantDatePipe],
  templateUrl: './rewards.html',
  styleUrl: './rewards.scss',
})
export class Rewards {
  protected readonly data = inject(OverviewService);
  protected readonly session = inject(SessionService);
  private readonly workspace = inject(WorkspaceService);
  private readonly api = inject(RewardsApi);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  protected readonly filter = signal<RewardStatus>('ACTIVE');
  protected readonly busy = signal<string | null>(null);
  protected readonly archived = signal<Reward[] | null>(null);
  protected readonly canEdit = computed(() => this.session.hasRole('ADMIN'));
  protected readonly canCancel = computed(() => this.session.hasRole('MANAGER'));

  protected readonly memberName = memberName;
  protected readonly tabs: { key: RewardStatus; label: string }[] = [
    { key: 'ACTIVE', label: 'Active' },
    { key: 'DRAFT', label: 'Draft' },
    { key: 'ARCHIVED', label: 'Archived' },
  ];

  protected readonly redeemedCount = computed(() => {
    const counts = new Map<string, number>();
    for (const r of this.data.redemptions()) {
      if (r.status !== 'CANCELLED') counts.set(r.rewardId, (counts.get(r.rewardId) ?? 0) + 1);
    }
    return counts;
  });

  protected readonly counts = computed(() => ({
    ACTIVE: this.data.rewards().filter((r) => r.status === 'ACTIVE').length,
    DRAFT: this.data.rewards().filter((r) => r.status === 'DRAFT').length,
    ARCHIVED: this.archived()?.length ?? null,
  }));

  protected readonly visible = computed(() => {
    const f = this.filter();
    const list =
      f === 'ARCHIVED'
        ? (this.archived() ?? [])
        : this.data.rewards().filter((r) => r.status === f);
    const counts = this.redeemedCount();
    return [...list].sort(
      (a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0) || a.pointCost - b.pointCost,
    );
  });

  protected readonly mostRedeemed = computed(() => {
    const counts = this.redeemedCount();
    const list = this.data
      .rewards()
      .map((r) => ({ name: r.name, count: counts.get(r.id) ?? 0 }))
      .filter((r) => r.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
    const max = Math.max(1, ...list.map((l) => l.count));
    return list.map((l) => ({ ...l, share: l.count / max }));
  });

  constructor() {
    this.api.listRewards({ status: 'ARCHIVED' }).subscribe({
      next: (list) => this.archived.set(list),
      error: () => this.archived.set([]),
    });
  }

  protected icon(r: Reward): string {
    let hash = 0;
    for (const ch of r.name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    return ICONS[hash % ICONS.length];
  }

  protected tile(r: Reward): number {
    let hash = 0;
    for (const ch of r.name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    return (hash % 6) + 1;
  }

  protected toggle(r: Reward): void {
    if (!this.canEdit() || this.busy()) return;
    const next: RewardStatus = r.status === 'ACTIVE' ? 'DRAFT' : 'ACTIVE';
    this.busy.set(r.id);
    this.api.updateReward(r.id, { status: next }).subscribe({
      next: () => {
        this.toast.show(`${r.name} is now ${next === 'ACTIVE' ? 'live' : 'paused'}`);
        this.busy.set(null);
        this.data.refresh();
      },
      error: (err: unknown) => {
        this.toast.show(describe(err), 'error');
        this.busy.set(null);
      },
    });
  }

  protected approve(r: Redemption): void {
    if (this.busy()) return;
    this.busy.set(r.id);
    const locationId = this.workspace.locationId() || r.location?.id || undefined;
    this.api.fulfilRedemption(r.id, locationId).subscribe({
      next: () => {
        this.toast.show(`Handed over ${r.reward.name} to ${memberName(r.account.member)}`);
        this.busy.set(null);
        this.data.refresh();
      },
      error: (err: unknown) => {
        this.toast.show(describe(err), 'error');
        this.busy.set(null);
      },
    });
  }

  protected async decline(r: Redemption): Promise<void> {
    if (this.busy()) return;
    const ok = await this.confirm.ask({
      title: `Cancel ${r.reward.name} for ${memberName(r.account.member)}?`,
      body: `${r.pointsSpent} points are refunded to the member and stock is restored. The redemption stays on record as cancelled.`,
      confirmLabel: 'Cancel and refund',
      destructive: true,
    });
    if (!ok) return;
    this.busy.set(r.id);
    this.api.cancelRedemption(r.id, 'Declined at the desk').subscribe({
      next: () => {
        this.toast.show('Cancelled and refunded');
        this.busy.set(null);
        this.data.refresh();
      },
      error: (err: unknown) => {
        this.toast.show(describe(err), 'error');
        this.busy.set(null);
      },
    });
  }
}

function describe(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    const message = (err.error as { message?: string | string[] } | null)?.message;
    if (Array.isArray(message)) return message.join(', ');
    return message ?? err.message;
  }
  return 'Something went wrong';
}
