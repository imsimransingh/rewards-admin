import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { HealthService } from '../../core/services/health.service';
import { environment } from '../../../environments/environment';

type ApiState = 'checking' | 'online' | 'offline';

@Component({
  selector: 'app-dashboard',
  imports: [MatCardModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  private readonly healthService = inject(HealthService);

  protected readonly apiBaseUrl = environment.apiBaseUrl;
  protected readonly apiState = signal<ApiState>('checking');
  protected readonly apiStatusText = signal('');

  constructor() {
    this.checkApiHealth();
  }

  protected checkApiHealth(): void {
    this.apiState.set('checking');
    this.healthService.getHealth().subscribe({
      next: (health) => {
        this.apiState.set('online');
        this.apiStatusText.set(health.status || 'ok');
      },
      error: () => {
        this.apiState.set('offline');
        this.apiStatusText.set('unreachable');
      },
    });
  }
}
