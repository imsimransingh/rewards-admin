import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import type {
  ActivityEventRecord,
  MemberDetail as MemberDetailModel,
  PointAccount,
  PointTransaction,
  Redemption,
} from '../../core/api/models';
import { RewardsApi } from '../../core/api/rewards-api';
import { SessionService } from '../../core/auth/session.service';
import {
  PointsPipe,
  RelativeTimePipe,
  SignedPointsPipe,
  TenantDatePipe,
  daysBetween,
  label,
  memberName,
} from '../../core/format/format';
import { OverviewService } from '../../core/insights/overview.service';
import { assessRisk, streakWeeks, visitsPerWeek, type MemberRisk } from '../../core/insights/risk';
import {
  Avatar,
  Button,
  Code,
  ConfirmService,
  Empty,
  Icon,
  Pill,
  ToastService,
} from '../../shared/ui';

type Tab = 'timeline' | 'ledger';

interface TimelineItem {
  id: string;
  kind: 'visit' | 'earn' | 'redeem' | 'adjust' | 'flag' | 'expire';
  title: string;
  detail: string;
  at: string;
}

/**
 * One member: risk score with its factors, points and membership facts, a
 * timeline (or the raw ledger), and the award / account panel on the right.
 */
@Component({
  selector: 'app-member-detail',
  imports: [
    FormsModule,
    RouterLink,
    Avatar,
    Button,
    Code,
    Empty,
    Icon,
    Pill,
    PointsPipe,
    SignedPointsPipe,
    RelativeTimePipe,
    TenantDatePipe,
  ],
  templateUrl: './member-detail.html',
  styleUrl: './member-detail.scss',
})
export class MemberDetail {
  private readonly api = inject(RewardsApi);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  protected readonly session = inject(SessionService);
  protected readonly data = inject(OverviewService);
  protected readonly label = label;

  readonly id = input.required<string>();
  /** `?award=1` focuses the award panel (from the risk table's Award points). */
  readonly award = input<string | undefined>(undefined);

  private readonly amountField = viewChild<ElementRef<HTMLInputElement>>('amountField');

  protected readonly member = signal<MemberDetailModel | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly tab = signal<Tab>('timeline');

  protected readonly events = signal<ActivityEventRecord[]>([]);
  protected readonly redemptions = signal<Redemption[]>([]);
  protected readonly ledgers = signal<Map<string, PointTransaction[]>>(new Map());
  protected readonly selectedAccountId = signal<string | null>(null);

  protected adjustAmount: number | null = null;
  protected adjustNote = '';
  protected adjustAccountId = '';
  protected readonly adjusting = signal(false);
  protected readonly adjustError = signal<string | null>(null);
  protected readonly working = signal(false);

  protected readonly name = computed(() => memberName(this.member()));
  protected readonly accounts = computed(() => this.member()?.pointAccounts ?? []);
  protected readonly canAdjust = computed(() => this.session.hasRole('MANAGER'));
  protected readonly canReverse = computed(() => this.session.hasRole('ADMIN'));

  protected readonly risk = computed<MemberRisk | null>(() => {
    const m = this.member();
    if (!m) return null;
    return assessRisk([m], this.events()).get(m.id) ?? null;
  });

  protected readonly gauge = computed(() => {
    const r = this.risk();
    const pct = r?.score ?? 0;
    const colour =
      r?.level === 'HIGH'
        ? 'var(--ra-danger)'
        : r?.level === 'MEDIUM'
          ? 'var(--ra-warning)'
          : 'var(--ra-success-mid)';
    return `conic-gradient(${colour} 0 ${pct}%, var(--ra-bg-muted) ${pct}% 100%)`;
  });

  protected readonly weeks = computed(() =>
    visitsPerWeek(
      this.events().map((e) => ({ occurredAt: e.event.occurredAt })),
      12,
    ),
  );
  protected readonly maxWeek = computed(() => Math.max(1, ...this.weeks().map((w) => w.count)));
  protected readonly quietWeeks = computed(() => {
    let n = 0;
    for (const w of [...this.weeks()].reverse()) {
      if (w.count === 0) n++;
      else break;
    }
    return n;
  });
  protected readonly streak = computed(() =>
    streakWeeks(this.events().map((e) => ({ occurredAt: e.event.occurredAt }))),
  );

  protected readonly earnedThisMonth = computed(() => {
    const start = new Date();
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    return this.events()
      .filter((e) => new Date(e.event.occurredAt) >= start)
      .reduce((s, e) => s + e.awards.reduce((x, a) => x + a.points, 0), 0);
  });

  protected readonly favourite = computed(() => {
    const counts = new Map<string, number>();
    for (const e of this.events()) {
      counts.set(e.event.activityType.name, (counts.get(e.event.activityType.name) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—';
  });

  protected readonly usualTime = computed(() => {
    const buckets = { Mornings: 0, Afternoons: 0, Evenings: 0 };
    const tz = this.session.timezone();
    for (const e of this.events()) {
      const hour = Number(
        new Intl.DateTimeFormat('en-AU', { hour: 'numeric', hour12: false, timeZone: tz }).format(
          new Date(e.event.occurredAt),
        ),
      );
      if (hour < 12) buckets.Mornings++;
      else if (hour < 17) buckets.Afternoons++;
      else buckets.Evenings++;
    }
    const best = Object.entries(buckets).sort((a, b) => b[1] - a[1])[0];
    return best && best[1] > 0 ? best[0] : '—';
  });

  protected readonly timeline = computed<TimelineItem[]>(() => {
    const items: TimelineItem[] = [];
    const programs = new Map(this.accounts().map((a) => [a.program.id, a.program.name]));
    for (const e of this.events()) {
      const pts = e.awards.reduce((s, a) => s + a.points, 0);
      items.push({
        id: e.event.id,
        kind: pts > 0 ? 'earn' : 'visit',
        title: pts > 0 ? `Earned ${pts} points` : e.event.activityType.name,
        detail: `${e.event.activityType.name}${e.event.location ? ' · ' + e.event.location.name : ''}${
          e.skipped.length
            ? ' · ' + e.skipped.length + ' rule' + (e.skipped.length === 1 ? '' : 's') + ' skipped'
            : ''
        }`,
        at: e.event.occurredAt,
      });
    }
    for (const r of this.redemptions()) {
      items.push({
        id: r.id,
        kind: 'redeem',
        title: `Redeemed ${r.reward.name} (${r.pointsSpent} pts)`,
        detail: `${label(r.status)} · code ${r.code}${programs.get(r.account.programId) ? ' · ' + programs.get(r.account.programId) : ''}`,
        at: r.createdAt,
      });
    }
    for (const [accountId, rows] of this.ledgers()) {
      const program = this.accounts().find((a) => a.id === accountId)?.program.name ?? '';
      for (const t of rows) {
        if (t.type === 'ADJUST' || t.type === 'REVERSAL' || t.type === 'EXPIRE') {
          items.push({
            id: t.id,
            kind: t.type === 'EXPIRE' ? 'expire' : 'adjust',
            title:
              t.type === 'EXPIRE'
                ? `${Math.abs(t.amount)} points expired`
                : `${t.type === 'REVERSAL' ? 'Reversed' : 'Adjusted'} ${t.amount > 0 ? '+' : '−'}${Math.abs(t.amount)} points`,
            detail: `${t.note ?? label(t.type)}${program ? ' · ' + program : ''}`,
            at: t.createdAt,
          });
        }
      }
    }
    const r = this.risk();
    if (r && r.level === 'HIGH') {
      items.push({
        id: 'risk-flag',
        kind: 'flag',
        title: 'Flagged high risk',
        detail: r.factors.map((f) => f.label).join(' · '),
        at: new Date(this.data.loadedAt() ?? Date.now()).toISOString(),
      });
    }
    return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 30);
  });

  protected readonly selectedLedger = computed(
    () => this.ledgers().get(this.selectedAccountId() ?? '') ?? [],
  );

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.load(id));
    });
    effect(() => {
      if (this.award() && this.member()) {
        setTimeout(() => this.amountField()?.nativeElement.focus({ preventScroll: false }), 50);
      }
    });
  }

  protected load(id: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getMember(id).subscribe({
      next: (member) => {
        this.member.set(member);
        this.loading.set(false);
        if (
          !this.selectedAccountId() ||
          !member.pointAccounts.some((a) => a.id === this.selectedAccountId())
        ) {
          this.selectedAccountId.set(member.pointAccounts[0]?.id ?? null);
        }
        if (!this.adjustAccountId) this.adjustAccountId = member.pointAccounts[0]?.id ?? '';
        for (const a of member.pointAccounts) this.loadLedger(a.id);
      },
      error: (err: unknown) => {
        this.error.set(describe(err));
        this.loading.set(false);
      },
    });
    this.api.listActivityEvents({ memberId: id, limit: 200 }).subscribe({
      next: (page) => this.events.set(page.items),
      error: () => this.events.set([]),
    });
    this.api.listRedemptions({ memberId: id, limit: 100 }).subscribe({
      next: (page) => this.redemptions.set(page.items),
      error: () => this.redemptions.set([]),
    });
  }

  private loadLedger(accountId: string): void {
    this.api.listTransactions(accountId, { limit: 100 }).subscribe({
      next: (page) => this.ledgers.update((m) => new Map(m).set(accountId, page.items)),
      error: () => undefined,
    });
  }

  protected focusAward(): void {
    this.amountField()?.nativeElement.focus();
  }

  protected accountOf(accountId: string): PointAccount | undefined {
    return this.accounts().find((a) => a.id === accountId);
  }

  protected rowClass(t: PointTransaction): string {
    if (t.type === 'ADJUST') return 'row--adjust';
    if (t.type === 'REVERSAL') return 'row--reversal';
    return '';
  }

  protected describeTransaction(t: PointTransaction): string {
    if (t.note) return t.note;
    switch (t.type) {
      case 'EARN':
        return 'Earned from activity';
      case 'REDEEM':
        return 'Redeemed a reward';
      case 'EXPIRE':
        return 'Expired lot';
      case 'REVERSAL':
        return 'Reversal';
      default:
        return 'Adjustment';
    }
  }

  protected submitAdjustment(): void {
    const account = this.accountOf(this.adjustAccountId);
    const amount = Number(this.adjustAmount);
    const note = this.adjustNote.trim();
    this.adjustError.set(null);
    if (!account) {
      this.adjustError.set('Choose a program.');
      return;
    }
    if (!Number.isInteger(amount) || amount === 0) {
      this.adjustError.set('Enter a whole number of points other than zero.');
      return;
    }
    if (!note) {
      this.adjustError.set('A note is required. It is shown in the ledger.');
      return;
    }
    this.adjusting.set(true);
    this.api
      .adjustPoints(account.id, {
        amount,
        note,
        idempotencyKey: `admin-${account.id}-${Date.now()}`,
      })
      .subscribe({
        next: () => {
          this.toast.show(
            `${amount > 0 ? 'Awarded' : 'Removed'} ${Math.abs(amount)} pts · ${account.program.name}`,
          );
          this.adjustAmount = null;
          this.adjustNote = '';
          this.adjusting.set(false);
          this.load(this.id());
          this.data.refresh();
        },
        error: (err: unknown) => {
          this.adjustError.set(describe(err));
          this.adjusting.set(false);
        },
      });
  }

  protected async reverse(t: PointTransaction): Promise<void> {
    const ok = await this.confirm.ask({
      title: `Reverse this ${t.type.toLowerCase()} of ${Math.abs(t.amount)} pts?`,
      body: 'A REVERSAL row is added to the ledger and the balance moves back. The original row stays.',
      confirmLabel: 'Reverse',
      destructive: true,
    });
    if (!ok) return;
    this.working.set(true);
    this.api.reverseTransaction(t.id, 'Reversed from the admin').subscribe({
      next: () => {
        this.toast.show('Reversal posted');
        this.working.set(false);
        this.load(this.id());
      },
      error: (err: unknown) => {
        this.toast.show(describe(err), 'error');
        this.working.set(false);
      },
    });
  }

  protected async toggleFreeze(account: PointAccount): Promise<void> {
    const member = this.member();
    if (!member) return;
    const freezing = account.status === 'ACTIVE';
    const ok = await this.confirm.ask({
      title: freezing
        ? `Freeze ${this.name()}'s ${account.program.name} account?`
        : `Reactivate ${this.name()}'s ${account.program.name} account?`,
      body: freezing
        ? 'Earning and redemption are blocked. Reversals are still allowed. The balance is kept.'
        : 'Earning and redemption resume immediately.',
      confirmLabel: freezing ? 'Freeze' : 'Reactivate',
      destructive: freezing,
    });
    if (!ok) return;
    this.working.set(true);
    this.api.updateAccountStatus(member.id, account.id, freezing ? 'FROZEN' : 'ACTIVE').subscribe({
      next: () => {
        this.toast.show(freezing ? 'Account frozen' : 'Account reactivated');
        this.working.set(false);
        this.load(member.id);
        this.data.refresh();
      },
      error: (err: unknown) => {
        this.toast.show(describe(err), 'error');
        this.working.set(false);
      },
    });
  }

  protected async setStatus(status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED'): Promise<void> {
    const member = this.member();
    if (!member) return;
    const copy = {
      ARCHIVED: {
        title: `Archive ${this.name()}?`,
        body: 'Nothing is deleted. The member is hidden from search and cannot earn or redeem. Balances are kept.',
        label: 'Archive',
      },
      INACTIVE: {
        title: `Mark ${this.name()} inactive?`,
        body: 'The member stays visible but cannot earn or redeem until reactivated.',
        label: 'Mark inactive',
      },
      ACTIVE: {
        title: `Reactivate ${this.name()}?`,
        body: 'The member can earn and redeem again.',
        label: 'Reactivate',
      },
    }[status];
    const ok = await this.confirm.ask({
      title: copy.title,
      body: copy.body,
      confirmLabel: copy.label,
      destructive: status !== 'ACTIVE',
    });
    if (!ok) return;
    this.working.set(true);
    this.api.updateMember(member.id, { status }).subscribe({
      next: () => {
        this.toast.show(`${this.name()} is now ${label(status).toLowerCase()}`);
        this.working.set(false);
        this.data.refresh();
        if (status === 'ARCHIVED') void this.router.navigate(['/members']);
        else this.load(member.id);
      },
      error: (err: unknown) => {
        this.toast.show(describe(err), 'error');
        this.working.set(false);
      },
    });
  }

  protected memberSince(): string {
    const m = this.member();
    return m ? `${daysBetween(m.joinedAt)} days` : '';
  }
}

function describe(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'The API is not reachable.';
    const body = err.error as {
      message?: string | string[];
      error?: string;
      balance?: number;
    } | null;
    if (body?.error === 'INSUFFICIENT_POINTS') {
      return `Not enough points. The balance is ${body.balance ?? 0} pts.`;
    }
    if (body?.error === 'ACCOUNT_NOT_ACTIVE') return 'This account is frozen or closed.';
    const message = body?.message;
    if (Array.isArray(message)) return message.join(', ');
    return message ?? err.message;
  }
  return 'Something went wrong';
}
