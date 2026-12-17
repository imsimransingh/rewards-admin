import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { SessionService } from '../auth/session.service';
import type { Organisation } from '../api/models';
import {
  PointsPipe,
  RelativeTimePipe,
  SignedPointsPipe,
  TenantDatePipe,
  fulfilmentLabel,
  initials,
  label,
  memberName,
  toneFor,
} from './format';

describe('points formatting', () => {
  it('formats integers with thousands separators and never rounds', () => {
    const pipe = new PointsPipe();
    expect(pipe.transform(1250)).toBe('1,250');
    expect(pipe.transform(0)).toBe('0');
    expect(pipe.transform(null)).toBe('—');
  });

  it('signs amounts with a true minus sign', () => {
    const pipe = new SignedPointsPipe();
    expect(pipe.transform(10)).toBe('+10');
    expect(pipe.transform(-500)).toBe('−500');
  });
});

describe('RelativeTimePipe', () => {
  const now = Date.parse('2026-09-08T12:00:00Z');
  const pipe = new RelativeTimePipe();

  it('describes recent times in minutes, hours and days', () => {
    expect(pipe.transform('2026-09-08T11:59:50Z', now)).toBe('Just now');
    expect(pipe.transform('2026-09-08T11:48:00Z', now)).toBe('12 min ago');
    expect(pipe.transform('2026-09-08T09:00:00Z', now)).toBe('3 h ago');
    expect(pipe.transform('2026-09-07T12:00:00Z', now)).toBe('Yesterday');
    expect(pipe.transform('2026-09-02T12:00:00Z', now)).toBe('6 days ago');
  });
});

describe('TenantDatePipe', () => {
  it('renders in the organisation timezone, not the browser timezone', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const session = TestBed.inject(SessionService);
    session.organisation.set({ timezone: 'Australia/Sydney' } as Organisation);
    const pipe = TestBed.runInInjectionContext(() => new TenantDatePipe());
    // 11:29 UTC is 21:29 in Sydney (AEST, UTC+10) on this date.
    expect(pipe.transform('2026-09-07T11:29:02.157Z')).toBe('7 Sept 2026, 21:29');
    expect(pipe.transform('2026-09-07T11:29:02.157Z', 'date')).toBe('7 Sept 2026');
  });
});

describe('labels and names', () => {
  it('keeps the STAFF role and the STAFF fulfilment mode apart', () => {
    expect(label('STAFF')).toBe('Staff');
    expect(fulfilmentLabel('STAFF')).toBe('Staff fulfilled');
    expect(fulfilmentLabel('SELF_SERVE')).toBe('Self-serve');
  });

  it('builds a member name from the best available fields', () => {
    expect(
      memberName({ firstName: 'Alex', lastName: 'Chen', displayName: 'Alex', email: null }),
    ).toBe('Alex Chen');
    expect(memberName({ firstName: null, lastName: null, displayName: 'Sam', email: null })).toBe(
      'Sam',
    );
    expect(memberName({ firstName: null, lastName: null, displayName: null, email: 'x@y.z' })).toBe(
      'x@y.z',
    );
    expect(initials('Alex Chen')).toBe('AC');
    expect(initials('Sam')).toBe('SA');
  });

  it('maps statuses to pill tones per the design guide', () => {
    expect(toneFor('ACTIVE')).toBe('success');
    expect(toneFor('REQUESTED')).toBe('warning');
    expect(toneFor('FROZEN')).toBe('danger');
    expect(toneFor('ARCHIVED')).toBe('muted');
  });
});
