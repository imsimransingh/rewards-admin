import { Injectable, signal } from '@angular/core';

const LOCATION_KEY = 'rewards-admin.locationId';

/** Cross-page working state: the location the operator is looking at. */
@Injectable({ providedIn: 'root' })
export class WorkspaceService {
  /** Empty string means "all locations". */
  readonly locationId = signal<string>(readLocation());

  setLocation(id: string): void {
    this.locationId.set(id);
    try {
      if (id) localStorage.setItem(LOCATION_KEY, id);
      else localStorage.removeItem(LOCATION_KEY);
    } catch {
      /* storage unavailable */
    }
  }
}

function readLocation(): string {
  try {
    return localStorage.getItem(LOCATION_KEY) ?? '';
  } catch {
    return '';
  }
}
