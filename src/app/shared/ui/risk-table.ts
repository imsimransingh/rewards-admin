import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import type { Member } from '../../core/api/models';
import { RelativeTimePipe, TenantDatePipe, memberName } from '../../core/format/format';
import type { MemberRisk, RiskLevel } from '../../core/insights/risk';
import { Avatar } from './avatar';
import { Button } from './button';
import { Empty } from './empty';
import { Icon } from './icon';
import { Pill } from './pill';

interface Row {
  member: Member;
  risk: MemberRisk;
  name: string;
  sub: string;
}

/**
 * "Members likely to lapse": filter tabs (All / High / Medium / Low) and the
 * ranked table with the reasons as chips. Used by Overview and At-risk members.
 */
@Component({
  selector: 'ra-risk-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Avatar, Button, Empty, Icon, Pill, RelativeTimePipe, TenantDatePipe],
  styles: `
    .tabs-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 14px 20px 6px;
    }
    .member {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .member__text {
      display: flex;
      flex-direction: column;
    }
    .member__name {
      font-weight: 700;
      color: var(--ra-text-primary);
    }
    .member__sub {
      font-size: 12px;
      color: var(--ra-text-tertiary);
    }
    .why {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .actions {
      display: flex;
      gap: 6px;
      justify-content: flex-end;
    }
    .last {
      color: var(--ra-text-secondary);
    }
  `,
  template: `
    <div class="tabs-row">
      <div class="ra-filter-tabs">
        @for (t of tabs; track t.key) {
          <button
            type="button"
            [attr.aria-pressed]="filter() === t.key"
            (click)="filter.set(t.key)"
          >
            {{ t.label }}<span class="count">{{ counts()[t.key] }}</span>
          </button>
        }
      </div>
      <ng-content />
    </div>
    <div class="ra-table-wrap">
      <table class="ra-table" aria-label="Members likely to lapse">
        <thead>
          <tr>
            <th>Member</th>
            <th>Risk</th>
            <th>Why</th>
            <th>Last visit</th>
            <th><span class="ra-visually-hidden">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          @if (loading()) {
            @for (i of [1, 2, 3, 4]; track i) {
              <tr>
                <td colspan="5"><span class="ra-skeleton"></span></td>
              </tr>
            }
          } @else if (visible().length === 0) {
            <tr>
              <td colspan="5">
                <ra-empty
                  icon="shield-check"
                  [title]="
                    filter() === 'ALL'
                      ? 'No members to show'
                      : 'Nobody at ' + filter().toLowerCase() + ' risk'
                  "
                  body="Risk is scored from visits, status, frozen accounts and balances."
                />
              </td>
            </tr>
          } @else {
            @for (row of visible(); track row.member.id) {
              <tr class="ra-row--clickable" (click)="open(row.member.id)">
                <td>
                  <div class="member">
                    <ra-avatar [name]="row.name" [size]="34" />
                    <div class="member__text">
                      <span class="member__name">{{ row.name }}</span>
                      <span class="member__sub">{{ row.sub }}</span>
                    </div>
                  </div>
                </td>
                <td><ra-pill [status]="row.risk.level" /></td>
                <td>
                  <div class="why">
                    @for (f of row.risk.factors.slice(0, 2); track f.label) {
                      <span class="ra-chip" [class.ra-chip--danger]="row.risk.level === 'HIGH'">{{
                        f.label
                      }}</span>
                    }
                    @if (row.risk.factors.length === 0) {
                      <span class="ra-chip ra-chip--success">Visiting regularly</span>
                    }
                  </div>
                </td>
                <td class="last" [title]="row.risk.lastVisit | tenantDate">
                  {{
                    row.risk.lastVisit ? (row.risk.lastVisit | relativeTime) : 'No visit on record'
                  }}
                </td>
                <td>
                  <div class="actions">
                    <a
                      raButton
                      variant="secondary"
                      [routerLink]="['/members', row.member.id]"
                      [queryParams]="{ award: 1 }"
                      (click)="$event.stopPropagation()"
                    >
                      <ra-icon name="award" [size]="15" />
                      Award points
                    </a>
                    <a
                      raButton
                      variant="secondary"
                      size="icon-sm"
                      [routerLink]="['/members', row.member.id]"
                      aria-label="Open member"
                      (click)="$event.stopPropagation()"
                    >
                      <ra-icon name="chevron-right" [size]="15" />
                    </a>
                  </div>
                </td>
              </tr>
            }
          }
        </tbody>
      </table>
    </div>
  `,
})
export class RiskTable {
  private readonly router = inject(Router);

  readonly members = input.required<Member[]>();
  readonly risk = input.required<Map<string, MemberRisk>>();
  readonly loading = input<boolean>(false);
  /** Show at most this many rows (Overview shows the top of the list). */
  readonly limit = input<number | null>(null);
  readonly search = input<string>('');

  protected readonly filter = signal<'ALL' | RiskLevel>('ALL');
  protected readonly tabs: { key: 'ALL' | RiskLevel; label: string }[] = [
    { key: 'ALL', label: 'All' },
    { key: 'HIGH', label: 'High' },
    { key: 'MEDIUM', label: 'Medium' },
    { key: 'LOW', label: 'Low' },
  ];

  private readonly rows = computed<Row[]>(() => {
    const risk = this.risk();
    const q = this.search().trim().toLowerCase();
    return this.members()
      .filter((m) => m.status !== 'ARCHIVED')
      .map((m) => {
        const r = risk.get(m.id);
        const programs = m.pointAccounts.map((a) => a.program.name).join(', ') || 'Not enrolled';
        return {
          member: m,
          risk: r ?? {
            memberId: m.id,
            score: 0,
            level: 'LOW' as RiskLevel,
            factors: [],
            lastVisit: null,
            daysSinceVisit: null,
            visits: 0,
          },
          name: memberName(m),
          sub: `${programs} · ${m.homeLocation?.name ?? 'No home location'}`,
        };
      })
      .filter(
        (row) => !q || row.name.toLowerCase().includes(q) || (row.member.email ?? '').includes(q),
      )
      .sort((a, b) => b.risk.score - a.risk.score || a.name.localeCompare(b.name));
  });

  protected readonly counts = computed(() => {
    const rows = this.rows();
    return {
      ALL: rows.length,
      HIGH: rows.filter((r) => r.risk.level === 'HIGH').length,
      MEDIUM: rows.filter((r) => r.risk.level === 'MEDIUM').length,
      LOW: rows.filter((r) => r.risk.level === 'LOW').length,
    };
  });

  protected readonly visible = computed(() => {
    const f = this.filter();
    const rows = this.rows().filter((r) => f === 'ALL' || r.risk.level === f);
    const limit = this.limit();
    return limit ? rows.slice(0, limit) : rows;
  });

  protected open(id: string): void {
    void this.router.navigate(['/members', id]);
  }
}
