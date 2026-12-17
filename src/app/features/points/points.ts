import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import type { EarningRule, Member } from '../../core/api/models';
import { RewardsApi } from '../../core/api/rewards-api';
import { SessionService } from '../../core/auth/session.service';
import { PointsPipe, memberName, totalBalance } from '../../core/format/format';
import { OverviewService } from '../../core/insights/overview.service';
import { streakWeeks } from '../../core/insights/risk';
import { Avatar, Button, Empty, Icon, PageHeader, ToastService } from '../../shared/ui';

interface LeaderRow {
  member: Member;
  name: string;
  program: string;
  thisMonth: number;
  total: number;
  streak: number;
  trend: 'up' | 'down' | 'flat';
}

/** Points: who is engaged, the earning rules and the programs. */
@Component({
  selector: 'app-points',
  imports: [RouterLink, Avatar, Button, Empty, Icon, PageHeader, PointsPipe],
  templateUrl: './points.html',
  styleUrl: './points.scss',
})
export class Points {
  protected readonly data = inject(OverviewService);
  protected readonly session = inject(SessionService);
  private readonly api = inject(RewardsApi);
  private readonly toast = inject(ToastService);

  protected readonly period = signal<'month' | 'all'>('month');
  protected readonly rules = signal<EarningRule[]>([]);
  protected readonly rulesLoading = signal(true);
  protected readonly togglingRule = signal<string | null>(null);
  protected readonly canEditRules = computed(() => this.session.hasRole('ADMIN'));

  private readonly monthStart = (() => {
    const d = new Date();
    d.setDate(1);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  })();

  private readonly lastMonthStart = (() => {
    const d = new Date(this.monthStart);
    d.setMonth(d.getMonth() - 1);
    return d.getTime();
  })();

  protected readonly issued = computed(() => {
    let month = 0;
    let previous = 0;
    for (const e of this.data.events()) {
      const t = new Date(e.event.occurredAt).getTime();
      const pts = e.awards.reduce((s, a) => s + a.points, 0);
      if (t >= this.monthStart) month += pts;
      else if (t >= this.lastMonthStart) previous += pts;
    }
    const delta = previous > 0 ? Math.round(((month - previous) / previous) * 100) : null;
    return { month, previous, delta };
  });

  protected readonly earning = computed(() => {
    const ids = new Set<string>();
    for (const e of this.data.events()) {
      if (new Date(e.event.occurredAt).getTime() >= this.monthStart && e.awards.length > 0) {
        ids.add(e.event.memberId);
      }
    }
    const total = this.data.members().filter((m) => m.status !== 'ARCHIVED').length;
    return { count: ids.size, total, pct: total ? Math.round((ids.size / total) * 100) : 0 };
  });

  protected readonly avgPerActive = computed(() => {
    const e = this.earning();
    return e.count ? Math.round(this.issued().month / e.count) : 0;
  });

  protected readonly held = computed(() =>
    this.data.members().reduce((s, m) => s + totalBalance(m), 0),
  );

  protected readonly leaderboard = computed<LeaderRow[]>(() => {
    const byMember = new Map<
      string,
      { month: number; prev: number; visits: { occurredAt: string }[] }
    >();
    for (const e of this.data.events()) {
      const row = byMember.get(e.event.memberId) ?? { month: 0, prev: 0, visits: [] };
      const t = new Date(e.event.occurredAt).getTime();
      const pts = e.awards.reduce((s, a) => s + a.points, 0);
      if (t >= this.monthStart) row.month += pts;
      else if (t >= this.lastMonthStart) row.prev += pts;
      row.visits.push({ occurredAt: e.event.occurredAt });
      byMember.set(e.event.memberId, row);
    }
    const rows = this.data
      .members()
      .filter((m) => m.status !== 'ARCHIVED')
      .map((m) => {
        const stats = byMember.get(m.id) ?? { month: 0, prev: 0, visits: [] };
        return {
          member: m,
          name: memberName(m),
          program: m.pointAccounts.map((a) => a.program.name).join(', ') || 'Not enrolled',
          thisMonth: stats.month,
          total: totalBalance(m),
          streak: streakWeeks(stats.visits),
          trend: stats.month > stats.prev ? 'up' : stats.month < stats.prev ? 'down' : 'flat',
        } as LeaderRow;
      });
    const key = this.period() === 'month' ? 'thisMonth' : 'total';
    return rows.sort((a, b) => b[key] - a[key] || b.total - a.total).slice(0, 10);
  });

  protected readonly programShare = computed(() => {
    const programs = this.data.programs().filter((p) => p.status !== 'ARCHIVED');
    const total = Math.max(1, ...programs.map((p) => p._count.pointAccounts));
    return programs.map((p) => ({ program: p, share: p._count.pointAccounts / total }));
  });

  constructor() {
    this.loadRules();
  }

  protected loadRules(): void {
    this.rulesLoading.set(true);
    this.api.listEarningRules({}).subscribe({
      next: (rules) => {
        this.rules.set(rules);
        this.rulesLoading.set(false);
      },
      error: () => this.rulesLoading.set(false),
    });
  }

  protected ruleSummary(r: EarningRule): string {
    const parts = [r.activityType.name];
    if (r.ruleType === 'PER_UNIT') parts.push(`per ${r.unitKey ?? 'unit'}`);
    if (r.maxEventsPerDay) parts.push(`max ${r.maxEventsPerDay}/day`);
    parts.push(r.program.name);
    return parts.join(' · ');
  }

  protected toggleRule(r: EarningRule): void {
    if (!this.canEditRules() || this.togglingRule()) return;
    const next = r.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    this.togglingRule.set(r.id);
    this.api.updateEarningRule(r.id, { status: next }).subscribe({
      next: (updated) => {
        this.rules.update((list) => list.map((x) => (x.id === r.id ? updated : x)));
        this.toast.show(`${r.name} ${next === 'ACTIVE' ? 'switched on' : 'switched off'}`);
        this.togglingRule.set(null);
      },
      error: (err: unknown) => {
        this.toast.show(describe(err), 'error');
        this.togglingRule.set(null);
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
