import { Component, inject } from '@angular/core';

import { PageTitleStrategy } from '../../core/page-title';
import { Empty, PageHeader } from '../../shared/ui';

/** Stand-in for screens that are designed but not built yet. */
@Component({
  selector: 'app-coming-soon',
  imports: [Empty, PageHeader],
  template: `
    <div class="ra-page">
      <ra-page-header [title]="title.current()" purpose="Next in the build order." />
      <div class="ra-card">
        <ra-empty
          icon="sparkles"
          [title]="title.current() + ' is not built yet'"
          body="The pattern for it is in docs/DESIGN.md. Data for it already exists in the API."
        />
      </div>
    </div>
  `,
})
export class ComingSoon {
  protected readonly title = inject(PageTitleStrategy);
}
