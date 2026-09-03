import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';

/**
 * Temporary stand-in page for feature areas that have not been built yet
 * (Members, Rewards, Redemptions). Reads the feature name from route data.
 */
@Component({
  selector: 'app-placeholder',
  imports: [MatCardModule, MatIconModule],
  templateUrl: './placeholder.html',
  styleUrl: './placeholder.scss',
})
export class Placeholder {
  private readonly route = inject(ActivatedRoute);

  protected readonly featureName = toSignal(
    this.route.data.pipe(map((data) => (data['featureName'] as string) ?? 'This feature')),
    { initialValue: 'This feature' },
  );
}
