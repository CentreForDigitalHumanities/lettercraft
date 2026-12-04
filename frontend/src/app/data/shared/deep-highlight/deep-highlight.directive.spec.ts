import { Component, signal, viewChild, ChangeDetectionStrategy } from '@angular/core';
import { DeepHighlightDirective } from './deep-highlight.directive';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HighlightService } from '@services/highlight.service';
import _ from 'underscore';

// JSDom does not support Highlight, so we create a fake one here with the 
// minimal interface needed for testing.
class FakeHighlight {
    private ranges = new Set<Range>();
    add(range: Range): void { this.ranges.add(range); }
    delete(range: Range): void { this.ranges.delete(range); }
    entries(): IterableIterator<Range> { return this.ranges.values(); }
    get size(): number { return this.ranges.size; }
}

const fakeHighlights = new Map<string, FakeHighlight>();

// Again: JSDom has no clue what Highlight is, so we register it globally here.
beforeAll(() => {
    Object.assign(globalThis, { Highlight: FakeHighlight });
    Object.assign(CSS, { highlights: fakeHighlights });
});


@Component({
    template: `
    <div lcDeepHighlight [query]="query()">
        <p>This is an <i>example</i> for testing.</p>
        <p>This is another <i>test</i> paragraph.</p>
    </div>
    `,
    imports: [DeepHighlightDirective],
    changeDetection: ChangeDetectionStrategy.Eager,
    providers: [HighlightService],
})
class HighlightTestComponent {
    query = signal<string>('');
    directive = viewChild(DeepHighlightDirective);
}

describe('DeepHighlightDirective', () => {
    let fixture: ComponentFixture<HighlightTestComponent>;
    let component: HighlightTestComponent;

    beforeEach(async () => {
        fixture = TestBed.createComponent(HighlightTestComponent);
        component = fixture.componentInstance;
    });

    it('creates an instance', () => {
        expect(component).toBeTruthy();
    });

    it('updates highlight ranges', () => {
        component.query.set('test');
        fixture.detectChanges();
        const highlight = fakeHighlights.get('search-highlight');
        expect(highlight).toBeTruthy();
        const [first, second] = [...(highlight?.entries() ?? [])];
        expect(first).toBeTruthy();
        expect(second).toBeTruthy();
    });
});
