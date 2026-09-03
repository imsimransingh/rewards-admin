import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('shows online status when the health check succeeds', async () => {
    const fixture = TestBed.createComponent(Dashboard);
    await fixture.whenStable();

    httpMock.expectOne(`${environment.apiBaseUrl}/health`).flush({ status: 'ok' });
    await fixture.whenStable();

    const status = fixture.nativeElement.querySelector('[data-testid="api-status"]');
    expect(status?.textContent).toContain('API is online');
  });

  it('shows a friendly offline message when the health check fails', async () => {
    const fixture = TestBed.createComponent(Dashboard);
    await fixture.whenStable();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/health`)
      .error(new ProgressEvent('error'), { status: 0 });
    await fixture.whenStable();

    const status = fixture.nativeElement.querySelector('[data-testid="api-status"]');
    expect(status?.textContent).toContain('API is unreachable');
  });
});
