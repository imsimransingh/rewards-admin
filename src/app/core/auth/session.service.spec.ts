import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import type { AuthMe, Organisation } from '../api/models';
import { SessionService } from './session.service';

const ORG = '00000000-0000-7000-8000-000000000001';

const me: AuthMe = {
  user: { id: 'u1', email: 'owner@demo-fitness.local', name: 'Dana Owner', isPlatformAdmin: false },
  staff: [
    {
      staffId: 's1',
      role: 'OWNER',
      organisation: { id: ORG, name: 'Demo Fitness', slug: 'demo-fitness', status: 'ACTIVE' },
    },
  ],
  members: [],
};

const organisation = {
  id: ORG,
  name: 'Demo Fitness',
  slug: 'demo-fitness',
  status: 'ACTIVE',
  timezone: 'Australia/Sydney',
  settings: { industry: 'gym' },
  createdAt: '',
  updatedAt: '',
  access: { staffRole: 'OWNER', memberId: null, platformAdmin: false },
} satisfies Organisation;

describe('SessionService', () => {
  let session: SessionService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    session = TestBed.inject(SessionService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('signs in with a dev token, loads the identity and selects the first organisation', async () => {
    const done = session.signInDev('Owner@Demo-Fitness.local');
    http.expectOne(`${environment.apiBaseUrl}/dev/token`).flush({ token: 't0k', expiresIn: '12h' });
    await Promise.resolve();
    http.expectOne(`${environment.apiBaseUrl}/auth/me`).flush(me);
    await Promise.resolve();
    http.expectOne(`${environment.apiBaseUrl}/organisations/${ORG}`).flush(organisation);
    await done;

    expect(session.isSignedIn()).toBe(true);
    expect(session.organisationId()).toBe(ORG);
    expect(session.timezone()).toBe('Australia/Sydney');
    expect(localStorage.getItem('rewards-admin.token')).toBe('t0k');
  });

  it('ranks roles so MANAGER passes STAFF checks but not ADMIN', async () => {
    session.organisation.set({
      ...organisation,
      access: { ...organisation.access, staffRole: 'MANAGER' },
    });
    expect(session.hasRole('STAFF')).toBe(true);
    expect(session.hasRole('MANAGER')).toBe(true);
    expect(session.hasRole('ADMIN')).toBe(false);
  });

  it('clears everything on sign-out', () => {
    localStorage.setItem('rewards-admin.token', 'x');
    session.organisation.set(organisation);
    session.clear();
    expect(session.isSignedIn()).toBe(false);
    expect(localStorage.getItem('rewards-admin.token')).toBeNull();
  });
});
