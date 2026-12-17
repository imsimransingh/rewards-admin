import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SessionService } from '../../core/auth/session.service';
import { PointsPipe, TenantDatePipe, memberName } from '../../core/format/format';
import { OverviewService } from '../../core/insights/overview.service';
import { visitsPerWeek } from '../../core/insights/risk';
import { Button, Icon, Kpi, RiskTable } from '../../shared/ui';

const WEEK = 7 * 86_400_000;

/**
 * Overview: who needs attention this week. KPIs, the lapse-risk table, visits
 * per week, most redeemed rewards and the desk queue. All from the shared
 * organisation snapshot.
 */
@Component({
  selector: 'app-overview',
  imports: [RouterLink, Button, Icon, Kpi, RiskTable, PointsPipe, TenantDatePipe],
  templateUrl: './overview.html',
  styleUrl: './overview.scss',
})
export class Overview {
  protected readonly data = inject(OverviewService);
  protected readonly session = inject(SessionService);
  protected readonly today = new Date();

  protected readonly activeMembers = computed(
    () => this.data.members().filter((m) => m.status !== 'ARCHIVED').length,
  );

  protected readonly atRisk = computed(() => {
    const levels = [...this.data.risk().values()];
    return {
      total: levels.filter((r) => r.level !== 'LOW').length,
      high: levels.filter((r) => r.level === 'HIGH').length,
    };
  });

  protected readonly weeks = computed(() =>
    visitsPerWeek(
      this.data.events().map((e) => ({ occurredAt: e.event.occurredAt })),
      8,
      this.data.loadedAt() ?? Date.now(),
    ),
  );

  protected readonly maxWeek = computed(() => Math.max(1, ...this.weeks().map((w) => w.count)));

  protected readonly visits = computed(() => {
    const weeks = this.weeks();
    const current = weeks[weeks.length - 1]?.count ?? 0;
    const previous = weeks.slice(-5, -1);
    const avg = previous.length ? previous.reduce((s, w) => s + w.count, 0) / previous.length : 0;
    const delta = avg > 0 ? Math.round(((current - avg) / avg) * 100) : null;
    return { current, delta };
  });

  protected readonly redeemed = computed(() => {
    const since = (this.data.loadedAt() ?? Date.now()) - WEEK;
    const rows = this.data
      .redemptions()
      .filter((r) => r.status !== 'CANCELLED' && new Date(r.createdAt).getTime() >= since);
    return { points: rows.reduce((s, r) => s + r.pointsSpent, 0), count: rows.length };
  });

  protected readonly mostRedeemed = computed(() => {
    const counts = new Map<string, { name: string; count: number }>();
    for (const r of this.data.redemptions()) {
      if (r.status === 'CANCELLED') continue;
      const c = counts.get(r.rewardId) ?? { name: r.reward.name, count: 0 };
      c.count += 1;
      counts.set(r.rewardId, c);
    }
    const list = [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 4);
    const max = Math.max(1, ...list.map((l) => l.count));
    return list.map((l) => ({ ...l, share: l.count / max }));
  });

  protected readonly oldestWaiting = computed(() => {
    const q = this.data.queue();
    if (q.length === 0) return null;
    const oldest = q.reduce((a, b) => (a.createdAt < b.createdAt ? a : b));
    return { name: memberName(oldest.account.member), reward: oldest.reward.name };
  });
}
