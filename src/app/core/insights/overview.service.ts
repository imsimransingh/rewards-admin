import { Injectable, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';

import type { ActivityEventRecord, Member, Program, Redemption, Reward } from '../api/models';
import { RewardsApi } from '../api/rewards-api';
import { assessRisk, type MemberRisk } from './risk';

/**
 * One shared snapshot of the organisation used by the Overview, At-risk, Points
 * and Rewards screens: members, recent activity, redemptions, rewards, programs
 * and the derived risk per member. Loaded once per sign-in, refreshed on demand.
 */
@Injectable({ providedIn: 'root' })
export class OverviewService {
  private readonly api = inject(RewardsApi);

  readonly loading = signal(false);
  readonly loadedAt = signal<number | null>(null);
  readonly error = signal<string | null>(null);

  readonly members = signal<Member[]>([]);
  readonly membersTruncated = signal(false);
  readonly events = signal<ActivityEventRecord[]>([]);
  readonly redemptions = signal<Redemption[]>([]);
  readonly rewards = signal<Reward[]>([]);
  readonly programs = signal<Program[]>([]);

  readonly risk = computed<Map<string, MemberRisk>>(() =>
    assessRisk(this.members(), this.events(), this.loadedAt() ?? Date.now()),
  );

  readonly queue = computed(() => this.redemptions().filter((r) => r.status === 'REQUESTED'));

  refresh(): void {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      members: this.api.listMembers({ limit: 200 }),
      events: this.api.listActivityEvents({ limit: 200 }),
      redemptions: this.api.listRedemptions({ limit: 200 }),
      rewards: this.api.listRewards({}),
      programs: this.api.listPrograms(),
    }).subscribe({
      next: ({ members, events, redemptions, rewards, programs }) => {
        this.members.set(members.items);
        this.membersTruncated.set(members.nextCursor !== null);
        this.events.set(events.items);
        this.redemptions.set(redemptions.items);
        this.rewards.set(rewards);
        this.programs.set(programs);
        this.loadedAt.set(Date.now());
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(err instanceof Error ? err.message : 'Could not load the organisation');
        this.loading.set(false);
      },
    });
  }

  ensureLoaded(): void {
    if (this.loadedAt() === null && !this.loading()) this.refresh();
  }

  reset(): void {
    this.members.set([]);
    this.events.set([]);
    this.redemptions.set([]);
    this.rewards.set([]);
    this.programs.set([]);
    this.loadedAt.set(null);
  }
}
