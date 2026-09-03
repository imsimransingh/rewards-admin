import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

/** Shape of the rewards API health endpoint response. */
export interface HealthStatus {
  status: string;
}

/**
 * Thin wrapper around the rewards API health endpoint.
 *
 * Serves as the reference pattern for API services in this project:
 * inject HttpClient, build URLs from `environment.apiBaseUrl`, and
 * return typed observables for components to consume.
 */
@Injectable({ providedIn: 'root' })
export class HealthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl;

  getHealth(): Observable<HealthStatus> {
    return this.http.get<HealthStatus>(`${this.baseUrl}/health`);
  }
}
