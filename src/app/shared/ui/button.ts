import { Directive, computed, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'lime' | 'destructive';
export type ButtonSize = 'md' | 'sm' | 'icon' | 'icon-sm';

/**
 * `<button raButton variant="primary">`. Applies the .ra-btn classes from
 * src/styles/_components.scss. Primary is the black button of the canvas,
 * secondary the white bordered one, lime the brand accent.
 */
@Directive({
  selector: 'button[raButton], a[raButton]',
  host: { '[class]': 'classes()' },
})
export class Button {
  readonly variant = input<ButtonVariant>('secondary');
  readonly size = input<ButtonSize>('md');

  protected readonly classes = computed(() => {
    const parts = ['ra-btn', `ra-btn--${this.variant()}`];
    if (this.size() !== 'md') parts.push(`ra-btn--${this.size()}`);
    return parts.join(' ');
  });
}
