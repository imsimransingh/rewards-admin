import type { ActivityEventRecord, Member } from '../api/models';
import { daysBetween } from '../format/format';

export type RiskLevel = 'HIGH' | 'MEDIUM' | 'LOW';

export interface RiskFactor {
  label: string;
  points: number;
}

export interface MemberRisk {
  memberId: string;
  score: number;
  level: RiskLevel;
  factors: RiskFactor[];
  lastVisit: string | null;
  daysSinceVisit: number | null;
  visits: number;
}

export interface VisitWeek {
  label: string;
  start: number;
  count: number;
  current: boolean;
}

const WEEK = 7 * 86_400_000;

/**
 * Lapse risk from what the API already knows: when the member last recorded any
 * activity, their status, frozen accounts and whether they hold any points.
 * Scores are additive and every factor is shown to the operator, so the number
 * is explainable rather than a black box.
 */
export function assessRisk(
  members: Member[],
  events: ActivityEventRecord[],
  now: number = Date.now(),
): Map<string, MemberRisk> {
  const lastVisit = new Map<string, string>();
  const visits = new Map<string, number>();
  for (const e of events) {
    const id = e.event.memberId;
    visits.set(id, (visits.get(id) ?? 0) + 1);
    const current = lastVisit.get(id);
    if (!current || e.event.occurredAt > current) lastVisit.set(id, e.event.occurredAt);
  }
  const windowStart =
    events.length > 0
      ? Math.min(...events.map((e) => new Date(e.event.occurredAt).getTime()))
      : now;

  const result = new Map<string, MemberRisk>();
  for (const m of members) {
    const factors: RiskFactor[] = [];
    const last = lastVisit.get(m.id) ?? null;
    const days = last ? daysBetween(last, now) : null;
    const joinedDays = daysBetween(m.joinedAt, now);

    if (days === null) {
      if (joinedDays > 30 && windowStart < now - 30 * 86_400_000) {
        factors.push({ label: 'No visit in 30+ days', points: 45 });
      } else if (joinedDays > 7) {
        factors.push({ label: 'No visit on record', points: 30 });
      } else {
        factors.push({ label: 'Joined this week, no visit yet', points: 10 });
      }
    } else if (days >= 21) {
      factors.push({ label: `No visit in ${days} days`, points: 45 });
    } else if (days >= 10) {
      factors.push({ label: `No visit in ${days} days`, points: 25 });
    } else if (days >= 5) {
      factors.push({ label: `Quiet for ${days} days`, points: 10 });
    }

    if (m.status === 'INACTIVE') factors.push({ label: 'Marked inactive', points: 20 });
    if (m.pointAccounts.some((a) => a.status === 'FROZEN')) {
      factors.push({ label: 'Account frozen', points: 15 });
    }
    if (m.pointAccounts.length === 0) {
      factors.push({ label: 'Not enrolled in a program', points: 15 });
    } else if (m.pointAccounts.every((a) => a.balance === 0) && joinedDays > 14) {
      factors.push({ label: 'No points balance', points: 10 });
    }
    const count = visits.get(m.id) ?? 0;
    if (count > 0 && count <= 2 && joinedDays > 30) {
      factors.push({ label: `Only ${count} visit${count === 1 ? '' : 's'} on record`, points: 10 });
    }

    const score = Math.min(
      100,
      factors.reduce((s, f) => s + f.points, 0),
    );
    const level: RiskLevel = score >= 60 ? 'HIGH' : score >= 30 ? 'MEDIUM' : 'LOW';
    result.set(m.id, {
      memberId: m.id,
      score,
      level,
      factors,
      lastVisit: last,
      daysSinceVisit: days,
      visits: count,
    });
  }
  return result;
}

/** Visits per week for the last `weeks` weeks, oldest first. Weeks start on Monday. */
export function visitsPerWeek(
  events: { occurredAt: string }[],
  weeks: number,
  now: number = Date.now(),
): VisitWeek[] {
  const today = new Date(now);
  const monday = new Date(today);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const currentStart = monday.getTime();
  const out: VisitWeek[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = currentStart - i * WEEK;
    const end = start + WEEK;
    const count = events.filter((e) => {
      const t = new Date(e.occurredAt).getTime();
      return t >= start && t < end;
    }).length;
    out.push({
      label: i === 0 ? 'This wk' : `W${isoWeek(new Date(start))}`,
      start,
      count,
      current: i === 0,
    });
  }
  return out;
}

function isoWeek(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
}

/** Consecutive weeks (ending this week or last) with at least one visit. */
export function streakWeeks(events: { occurredAt: string }[], now: number = Date.now()): number {
  const weeks = visitsPerWeek(events, 26, now).reverse();
  let streak = 0;
  let index = weeks[0]?.count === 0 ? 1 : 0; // allow the current week to be empty
  for (; index < weeks.length; index++) {
    if (weeks[index].count > 0) streak++;
    else break;
  }
  return streak;
}
