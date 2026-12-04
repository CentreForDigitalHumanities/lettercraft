import { Component, computed, input, ChangeDetectionStrategy } from '@angular/core';
import { highlightSegments } from '../../utils/highlight';

/**
 * Renders text with query highlighting.
 */
@Component({
    selector: 'lc-text-highlight',
    imports: [],
    templateUrl: './text-highlight.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './text-highlight.component.scss',
})
export class TextHighlightComponent {
    text = input.required<string>();
    query = input<string>();

    segments = computed(() => highlightSegments(this.text(), this.query()));
}
