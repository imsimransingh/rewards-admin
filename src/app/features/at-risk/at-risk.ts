import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { OverviewService } from '../../core/insights/overview.service';
import { Button, Icon, PageHeader, RiskTable } from '../../shared/ui';

/** Every member ranked by lapse risk, with the reasons. */
@Component({
  selector: 'app-at-risk',
  imports: [FormsModule, Button, Icon, PageHeader, RiskTable],
  template: `
    <div class="ra-page">
      <ra-page-header
        title="At-risk members"
        purpose="Everyone ranked by how likely they are to lapse, and why. Open a member to award points or freeze the account."
      >
        <button
          type="button"
          raButton
          variant="secondary"
          (click)="data.refresh()"
          [disabled]="data.loading()"
        >
          <ra-icon name="refresh-cw" [size]="15" />
          Refresh
        </button>
      </ra-page-header>

      <section class="ra-card">
        <ra-risk-table
          [members]="data.members()"
          [risk]="data.risk()"
          [loading]="data.loading()"
          [search]="search()"
        >
          <div class="ra-input-wrap search">
            <span class="ra-prefix-icon"><ra-icon name="search" [size]="15" /></span>
            <input
              class="ra-input"
              type="search"
              placeholder="Filter by name or email"
              aria-label="Filter members"
              [ngModel]="search()"
              (ngModelChange)="search.set($event)"
            />
          </div>
        </ra-risk-table>
      </section>
    </div>
  `,
  styles: `
    .search {
      width: 260px;
    }
  `,
})
export class AtRisk {
  protected readonly data = inject(OverviewService);
  protected readonly search = signal('');
}
