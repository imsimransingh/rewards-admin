import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import type { Member, MemberStatus } from '../../core/api/models';
import { RewardsApi } from '../../core/api/rewards-api';
import {
  PointsPipe,
  RelativeTimePipe,
  TenantDatePipe,
  memberName,
  totalBalance,
} from '../../core/format/format';
import { OverviewService } from '../../core/insights/overview.service';
import { Avatar, Button, Empty, Icon, PageHeader, Pill } from '../../shared/ui';

const PAGE = 25;

/** Members: search, status tabs and the table, cursor paginated. */
@Component({
  selector: 'app-members-list',
  imports: [
    FormsModule,
    RouterLink,
    Avatar,
    Button,
    Empty,
    Icon,
    PageHeader,
    Pill,
    PointsPipe,
    RelativeTimePipe,
    TenantDatePipe,
  ],
  templateUrl: './members-list.html',
  styleUrl: './members-list.scss',
})
export class MembersList {
  private readonly api = inject(RewardsApi);
  private readonly router = inject(Router);
  protected readonly data = inject(OverviewService);

  /** Bound from the `?q=` query param (header search lands here). */
  readonly q = input<string>('');

  protected readonly search = signal('');
  protected readonly status = signal<MemberStatus | ''>('');
  protected readonly items = signal<Member[]>([]);
  protected readonly nextCursor = signal<string | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadingMore = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly memberName = memberName;
  protected readonly totalBalance = totalBalance;
  protected readonly tabs: { key: MemberStatus | ''; label: string }[] = [
    { key: '', label: 'Active & inactive' },
    { key: 'ACTIVE', label: 'Active' },
    { key: 'INACTIVE', label: 'Inactive' },
    { key: 'ARCHIVED', label: 'Archived' },
  ];

  protected readonly counts = computed(() => {
    const all = this.data.members();
    return {
      '': all.filter((m) => m.status !== 'ARCHIVED').length,
      ACTIVE: all.filter((m) => m.status === 'ACTIVE').length,
      INACTIVE: all.filter((m) => m.status === 'INACTIVE').length,
      ARCHIVED: null,
    } as Record<string, number | null>;
  });

  private debounce: ReturnType<typeof setTimeout> | null = null;
  private requestId = 0;

  constructor() {
    effect(() => {
      const q = this.q();
      untracked(() => this.search.set(q));
    });
    effect(() => {
      const q = this.search();
      const status = this.status();
      untracked(() => this.load(q, status));
    });
  }

  protected lastVisit(m: Member): string | null {
    return this.data.risk().get(m.id)?.lastVisit ?? null;
  }

  protected onSearch(value: string): void {
    if (this.debounce) clearTimeout(this.debounce);
    this.debounce = setTimeout(() => {
      this.search.set(value);
      void this.router.navigate([], { queryParams: value ? { q: value } : {}, replaceUrl: true });
    }, 250);
  }

  protected load(q: string, status: MemberStatus | '', cursor: string | null = null): void {
    const id = ++this.requestId;
    if (cursor) this.loadingMore.set(true);
    else this.loading.set(true);
    this.error.set(null);

    this.api
      .listMembers({ q: q || undefined, status: status || undefined, limit: PAGE, cursor })
      .subscribe({
        next: (page) => {
          if (id !== this.requestId) return;
          this.items.set(cursor ? [...this.items(), ...page.items] : page.items);
          this.nextCursor.set(page.nextCursor);
          this.loading.set(false);
          this.loadingMore.set(false);
        },
        error: (err: unknown) => {
          if (id !== this.requestId) return;
          this.error.set(describe(err));
          this.loading.set(false);
          this.loadingMore.set(false);
        },
      });
  }

  protected loadMore(): void {
    const cursor = this.nextCursor();
    if (cursor) this.load(this.search(), this.status(), cursor);
  }

  protected open(member: Member): void {
    void this.router.navigate(['/members', member.id]);
  }
}

function describe(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'The API is not reachable.';
    if (err.status === 403) return 'Your role cannot list members.';
    const message = (err.error as { message?: string | string[] } | null)?.message;
    if (Array.isArray(message)) return message.join(', ');
    return message ?? err.message;
  }
  return 'Something went wrong';
}
