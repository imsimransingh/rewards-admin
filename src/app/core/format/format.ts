import { Pipe, PipeTransform, inject } from '@angular/core';

import { SessionService } from '../auth/session.service';
import type { Member } from '../api/models';

const MINUS = '−';
const integer = new Intl.NumberFormat('en-AU', { maximumFractionDigits: 0 });

/** `1250` → `1,250`. Points are integers; never rounded, never abbreviated. */
@Pipe({ name: 'pts' })
export class PointsPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    if (value === null || value === undefined) return '—';
    return integer.format(Math.abs(value));
  }
}

/** `10` → `+10`, `-500` → `−500` (true minus). For ledgers and feeds. */
@Pipe({ name: 'signedPts' })
export class SignedPointsPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    if (value === null || value === undefined) return '—';
    const sign = value < 0 ? MINUS : '+';
    return `${sign}${integer.format(Math.abs(value))}`;
  }
}

/** Dates in the tenant's timezone, never the browser's. */
@Pipe({ name: 'tenantDate' })
export class TenantDatePipe implements PipeTransform {
  private readonly session = inject(SessionService);

  transform(
    value: string | Date | null | undefined,
    style: 'date' | 'datetime' | 'long' | 'time' | 'month' = 'datetime',
  ): string {
    if (!value) return '—';
    const date = typeof value === 'string' ? new Date(value) : value;
    let options: Intl.DateTimeFormatOptions;
    switch (style) {
      case 'date':
        options = { day: 'numeric', month: 'short', year: 'numeric' };
        break;
      case 'long':
        options = { weekday: 'long', day: 'numeric', month: 'long' };
        break;
      case 'time':
        options = { hour: 'numeric', minute: '2-digit', hour12: true };
        break;
      case 'month':
        options = { month: 'short', year: 'numeric' };
        break;
      default:
        options = {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        };
    }
    return new Intl.DateTimeFormat('en-AU', {
      ...options,
      timeZone: this.session.timezone(),
    }).format(date);
  }
}

/** `12 min ago`, `Yesterday`, `3 days ago`. Pair with the absolute date in a title. */
@Pipe({ name: 'relativeTime' })
export class RelativeTimePipe implements PipeTransform {
  transform(value: string | Date | null | undefined, now: number = Date.now()): string {
    if (!value) return '—';
    const then = typeof value === 'string' ? new Date(value).getTime() : value.getTime();
    const seconds = Math.round((now - then) / 1000);
    if (seconds < 45) return 'Just now';
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} h ago`;
    const days = Math.round(hours / 24);
    if (days === 1) return 'Yesterday';
    if (days < 30) return `${days} days ago`;
    const months = Math.round(days / 30);
    if (months < 12) return `${months} mo ago`;
    return `${Math.round(months / 12)} y ago`;
  }
}

/** Two-letter initials for avatars. */
export function initials(name: string | null | undefined): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Stable pastel slot (1–6) for a name, so an avatar keeps its colour. */
export function pastelIndex(name: string | null | undefined): number {
  let hash = 0;
  for (const ch of name ?? '') hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return (hash % 6) + 1;
}

/** Best display name for a member: "Alex Chen", else display name, else email. */
export function memberName(
  m:
    | (Pick<Member, 'firstName' | 'lastName' | 'displayName'> & { email?: string | null })
    | null
    | undefined,
): string {
  if (!m) return 'Unknown member';
  const full = [m.firstName, m.lastName].filter(Boolean).join(' ');
  return full || m.displayName || m.email || 'Unnamed member';
}

/** Sum of balances across all of a member's point accounts. */
export function totalBalance(m: Pick<Member, 'pointAccounts'>): number {
  return m.pointAccounts.reduce((sum, a) => sum + a.balance, 0);
}

/** Fulfilment mode label. Separate from `label` because STAFF is also a role. */
export function fulfilmentLabel(mode: 'SELF_SERVE' | 'STAFF' | null | undefined): string {
  if (!mode) return '—';
  return mode === 'STAFF' ? 'Staff fulfilled' : 'Self-serve';
}

/** Human labels for API enums (roles, statuses, sources, rule types, risk levels). */
export function label(value: string | null | undefined): string {
  if (!value) return '—';
  const map: Record<string, string> = {
    SELF_SERVE: 'Self-serve',
    STAFF: 'Staff',
    PER_UNIT: 'Per unit',
    FIXED: 'Fixed',
    REQUESTED: 'Requested',
    FULFILLED: 'Fulfilled',
    CANCELLED: 'Cancelled',
    ACTIVE: 'Active',
    INACTIVE: 'Inactive',
    ARCHIVED: 'Archived',
    DRAFT: 'Draft',
    FROZEN: 'Frozen',
    CLOSED: 'Closed',
    DISABLED: 'Disabled',
    OWNER: 'Owner',
    ADMIN: 'Admin',
    MANAGER: 'Manager',
    HIGH: 'High',
    MEDIUM: 'Medium',
    LOW: 'Low',
  };
  return map[value] ?? value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, ' ');
}

/** Status → pill tone. */
export type PillTone = 'success' | 'warning' | 'danger' | 'muted' | 'live';

export function toneFor(status: string | null | undefined): PillTone {
  switch (status) {
    case 'ACTIVE':
    case 'FULFILLED':
    case 'ENABLED':
    case 'LOW':
      return 'success';
    case 'REQUESTED':
    case 'PENDING':
    case 'DRAFT':
    case 'MEDIUM':
      return 'warning';
    case 'FROZEN':
    case 'SUSPENDED':
    case 'HIGH':
      return 'danger';
    default:
      return 'muted';
  }
}

/** Days between an instant and now, floored. */
export function daysBetween(from: string | Date, to: number = Date.now()): number {
  const start = typeof from === 'string' ? new Date(from).getTime() : from.getTime();
  return Math.floor((to - start) / 86_400_000);
}
