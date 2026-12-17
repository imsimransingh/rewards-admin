import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { SessionService } from '../auth/session.service';
import type {
  ActiveInactive,
  ActivityEventRecord,
  ActivityType,
  EarningRule,
  FulfilmentMode,
  LedgerPage,
  LedgerPostResult,
  Location,
  Member,
  MemberDetail,
  MemberStatus,
  Page,
  PointAccount,
  PointAccountStatus,
  Program,
  ProgramStatus,
  Redemption,
  RedemptionStatus,
  Reward,
  RewardStatus,
  StaffMember,
} from './models';

type Query = Record<string, string | number | boolean | null | undefined>;

/**
 * Typed client for every organisation-scoped route the admin uses. Paths mirror
 * rewards-api/docs/TESTING.md. All calls are scoped to the organisation selected
 * in SessionService.
 */
@Injectable({ providedIn: 'root' })
export class RewardsApi {
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionService);
  private readonly base = environment.apiBaseUrl;

  // --- members --------------------------------------------------------------

  listMembers(query: {
    q?: string;
    status?: MemberStatus;
    limit?: number;
    cursor?: string | null;
  }): Observable<Page<Member>> {
    return this.get('members', query);
  }

  getMember(id: string): Observable<MemberDetail> {
    return this.get(`members/${id}`);
  }

  createMember(body: {
    firstName?: string;
    lastName?: string;
    displayName?: string;
    email?: string;
    phone?: string;
    homeLocationId?: string;
    programIds?: string[];
  }): Observable<MemberDetail> {
    return this.post('members', body);
  }

  updateMember(
    id: string,
    body: Partial<{
      firstName: string;
      lastName: string;
      displayName: string;
      email: string;
      phone: string;
      homeLocationId: string;
      status: MemberStatus;
      metadata: Record<string, unknown>;
    }>,
  ): Observable<MemberDetail> {
    return this.patch(`members/${id}`, body);
  }

  enrolMember(id: string, programId: string): Observable<PointAccount> {
    return this.post(`members/${id}/enrolments`, { programId });
  }

  updateAccountStatus(
    memberId: string,
    accountId: string,
    status: PointAccountStatus,
  ): Observable<PointAccount> {
    return this.patch(`members/${memberId}/accounts/${accountId}`, { status });
  }

  // --- ledger ---------------------------------------------------------------

  listTransactions(
    accountId: string,
    query: { limit?: number; cursor?: string | null },
  ): Observable<LedgerPage> {
    return this.get(`accounts/${accountId}/transactions`, query);
  }

  adjustPoints(
    accountId: string,
    body: { amount: number; note: string; idempotencyKey?: string },
  ): Observable<LedgerPostResult> {
    return this.post(`accounts/${accountId}/adjustments`, body);
  }

  reverseTransaction(transactionId: string, note: string): Observable<LedgerPostResult> {
    return this.post(`transactions/${transactionId}/reverse`, { note });
  }

  // --- programs, rules, activity ------------------------------------------

  listPrograms(): Observable<Program[]> {
    return this.get('programs');
  }

  createProgram(body: {
    name: string;
    description?: string;
    pointsExpiryDays?: number | null;
    fulfilmentMode?: FulfilmentMode;
    autoEnrol?: boolean;
    status?: 'DRAFT' | 'ACTIVE';
  }): Observable<Program> {
    return this.post('programs', body);
  }

  updateProgram(
    id: string,
    body: Partial<{
      name: string;
      description: string;
      pointsExpiryDays: number | null;
      fulfilmentMode: FulfilmentMode;
      autoEnrol: boolean;
      status: ProgramStatus;
    }>,
  ): Observable<Program> {
    return this.patch(`programs/${id}`, body);
  }

  listActivityTypes(): Observable<ActivityType[]> {
    return this.get('activity-types');
  }

  listEarningRules(query: {
    programId?: string;
    activityTypeId?: string;
  }): Observable<EarningRule[]> {
    return this.get('earning-rules', query);
  }

  updateEarningRule(
    id: string,
    body: Partial<{
      name: string;
      points: number;
      maxEventsPerDay: number | null;
      status: ActiveInactive;
    }>,
  ): Observable<EarningRule> {
    return this.patch(`earning-rules/${id}`, body);
  }

  listActivityEvents(query: {
    memberId?: string;
    activityTypeId?: string;
    locationId?: string;
    limit?: number;
    cursor?: string | null;
  }): Observable<Page<ActivityEventRecord>> {
    return this.get('activity-events', query);
  }

  recordActivity(body: {
    memberId: string;
    activityTypeCode: string;
    locationId?: string;
    occurredAt?: string;
    metadata?: Record<string, unknown>;
    idempotencyKey?: string;
  }): Observable<ActivityEventRecord> {
    return this.post('activity-events', body);
  }

  // --- rewards and redemptions ---------------------------------------------

  listRewards(query: { programId?: string; status?: RewardStatus }): Observable<Reward[]> {
    return this.get('rewards', query);
  }

  updateReward(
    id: string,
    body: Partial<{
      name: string;
      description: string;
      pointCost: number;
      stockRemaining: number | null;
      perMemberLimit: number | null;
      status: RewardStatus;
    }>,
  ): Observable<Reward> {
    return this.patch(`rewards/${id}`, body);
  }

  listRedemptions(query: {
    status?: RedemptionStatus;
    memberId?: string;
    rewardId?: string;
    limit?: number;
    cursor?: string | null;
  }): Observable<Page<Redemption>> {
    return this.get('redemptions', query);
  }

  getRedemptionByCode(code: string): Observable<Redemption> {
    return this.get(`redemptions/by-code/${encodeURIComponent(code)}`);
  }

  fulfilRedemption(id: string, locationId?: string): Observable<Redemption> {
    return this.post(`redemptions/${id}/fulfil`, locationId ? { locationId } : {});
  }

  cancelRedemption(id: string, reason: string): Observable<Redemption> {
    return this.post(`redemptions/${id}/cancel`, { reason });
  }

  counterRedeem(body: {
    memberId: string;
    rewardId: string;
    locationId?: string;
    idempotencyKey?: string;
  }): Observable<{ redemption: Redemption; replayed: boolean }> {
    return this.post('redemptions', body);
  }

  // --- organisation ---------------------------------------------------------

  listLocations(): Observable<Location[]> {
    return this.get('locations');
  }

  listStaff(): Observable<StaffMember[]> {
    return this.get('staff');
  }

  // --- plumbing -------------------------------------------------------------

  private orgUrl(path: string): string {
    const orgId = this.session.organisationId();
    if (!orgId) {
      throw new Error('No organisation selected');
    }
    return `${this.base}/organisations/${orgId}/${path}`;
  }

  private get<T>(path: string, query?: Query): Observable<T> {
    return this.http.get<T>(this.orgUrl(path), { params: toParams(query) });
  }

  private post<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<T>(this.orgUrl(path), body);
  }

  private patch<T>(path: string, body: unknown): Observable<T> {
    return this.http.patch<T>(this.orgUrl(path), body);
  }
}

function toParams(query?: Query): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') {
      params = params.set(key, String(value));
    }
  }
  return params;
}
