/**
 * Response shapes of the rewards API, as returned by the NestJS services
 * (rewards-api/src/modules). Keep these in step with the API; they are the
 * only place the admin knows field names.
 */

export type StaffRole = 'OWNER' | 'ADMIN' | 'MANAGER' | 'STAFF';
export type MemberStatus = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
export type PointAccountStatus = 'ACTIVE' | 'FROZEN' | 'CLOSED';
export type ProgramStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
export type FulfilmentMode = 'SELF_SERVE' | 'STAFF';
export type RewardStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
export type RedemptionStatus = 'REQUESTED' | 'FULFILLED' | 'CANCELLED';
export type PointTransactionType = 'EARN' | 'REDEEM' | 'ADJUST' | 'REVERSAL' | 'EXPIRE';
export type EarningRuleType = 'FIXED' | 'PER_UNIT';
export type ActiveInactive = 'ACTIVE' | 'INACTIVE';
export type StaffStatus = 'ACTIVE' | 'DISABLED';

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export interface AuthUser {
  id: string;
  email: string | null;
  name: string | null;
  isPlatformAdmin: boolean;
}

export interface OrganisationSummary {
  id: string;
  name: string;
  slug: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED';
}

export interface AuthMe {
  user: AuthUser;
  staff: { staffId: string; role: StaffRole; organisation: OrganisationSummary }[];
  members: { memberId: string; status: MemberStatus; organisation: OrganisationSummary }[];
}

export interface Organisation extends OrganisationSummary {
  timezone: string;
  settings: Record<string, unknown> & { industry?: string; memberTerm?: string };
  createdAt: string;
  updatedAt: string;
  access: { staffRole: StaffRole | null; memberId: string | null; platformAdmin: boolean };
}

export interface Location {
  id: string;
  name: string;
  status: 'ACTIVE' | 'INACTIVE';
  timezone: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  region: string | null;
  postcode: string | null;
  country: string | null;
  createdAt: string;
}

export interface StaffMember {
  id: string;
  role: StaffRole;
  status: StaffStatus;
  user: { id: string; email: string | null; name: string | null };
  locationIds: string[];
  allLocations: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Program {
  id: string;
  name: string;
  description: string | null;
  status: ProgramStatus;
  pointsExpiryDays: number | null;
  fulfilmentMode: FulfilmentMode;
  autoEnrol: boolean;
  createdAt: string;
  archivedAt: string | null;
  _count: { pointAccounts: number; rewards: number; earningRules: number };
}

export interface PointAccount {
  id: string;
  balance: number;
  status: PointAccountStatus;
  enrolledAt: string;
  program: { id: string; name: string; status: ProgramStatus };
}

export interface Member {
  id: string;
  userId: string | null;
  firstName: string | null;
  lastName: string | null;
  displayName: string | null;
  email: string | null;
  phone: string | null;
  status: MemberStatus;
  homeLocationId: string | null;
  homeLocation: { id: string; name: string } | null;
  joinedAt: string;
  metadata: Record<string, unknown>;
  archivedAt: string | null;
  pointAccounts: PointAccount[];
}

export interface MemberDetail extends Member {
  externalReferences: { system: string; externalId: string }[];
}

export interface PointTransaction {
  id: string;
  pointAccountId: string;
  type: PointTransactionType;
  amount: number;
  balanceAfter: number;
  activityEventId: string | null;
  earningRuleId: string | null;
  redemptionId: string | null;
  reversalOfId: string | null;
  createdByUserId: string | null;
  note: string | null;
  createdAt: string;
}

export interface LedgerPage extends Page<PointTransaction> {
  account: { id: string; memberId: string; balance: number; programId: string };
}

export interface ActivityType {
  id: string;
  code: string;
  name: string;
  description: string | null;
  status: ActiveInactive;
  _count?: { earningRules: number };
}

export interface EarningRule {
  id: string;
  programId: string;
  activityTypeId: string;
  name: string;
  ruleType: EarningRuleType;
  points: number;
  unitKey: string | null;
  maxEventsPerDay: number | null;
  activeFrom: string | null;
  activeTo: string | null;
  status: ActiveInactive;
  program: { id: string; name: string; status: ProgramStatus };
  activityType: { id: string; code: string; name: string; status: ActiveInactive };
}

export interface ActivityEventRecord {
  event: {
    id: string;
    memberId: string;
    activityTypeId: string;
    locationId: string | null;
    occurredAt: string;
    source: 'STAFF' | 'MEMBER' | 'IMPORT' | 'API' | 'SYSTEM';
    recordedByUserId: string | null;
    metadata: Record<string, unknown>;
    createdAt: string;
    activityType: { id: string; code: string; name: string };
    location: { id: string; name: string } | null;
  };
  awards: { transactionId: string; programId: string; earningRuleId: string; points: number }[];
  skipped: { programId: string; earningRuleId: string; reason: string }[];
  replayed?: boolean;
}

export interface Reward {
  id: string;
  programId: string;
  name: string;
  description: string | null;
  pointCost: number;
  status: RewardStatus;
  fulfilmentMode: FulfilmentMode | null;
  availableFrom: string | null;
  availableTo: string | null;
  stockRemaining: number | null;
  perMemberLimit: number | null;
  imageUrl: string | null;
  createdAt: string;
  archivedAt: string | null;
  program: { id: string; name: string; status: ProgramStatus; fulfilmentMode: FulfilmentMode };
  _count: { redemptions: number };
}

export interface Redemption {
  id: string;
  pointAccountId: string;
  rewardId: string;
  pointsSpent: number;
  status: RedemptionStatus;
  code: string;
  locationId: string | null;
  fulfilledByUserId: string | null;
  fulfilledAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
  reward: { id: string; name: string; pointCost: number; imageUrl: string | null };
  account: {
    id: string;
    programId: string;
    member: {
      id: string;
      displayName: string | null;
      firstName: string | null;
      lastName: string | null;
    };
  };
  location: { id: string; name: string } | null;
}

export interface LedgerPostResult {
  transaction: PointTransaction;
  replayed: boolean;
}

export interface ApiError {
  statusCode: number;
  message: string | string[];
  error?: string;
  balance?: number;
  requested?: number;
}
