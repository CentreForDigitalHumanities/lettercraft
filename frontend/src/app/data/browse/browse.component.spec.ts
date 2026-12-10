import { type MockedFunction, type MockedObject } from "vitest";
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrowseComponent } from './browse.component';
import { SearchService } from '@services/search.service';
import { BrowseSearchGQL, BrowseSearchQuery, BrowseSourcesPageGQL, BrowseEpisodesPageGQL, BrowseAgentsPageGQL, BrowseLettersPageGQL, BrowseGiftsPageGQL, BrowseLocationsPageGQL, } from 'generated/graphql';
import { of, Subject } from 'rxjs';
import { NgbNavModule } from '@ng-bootstrap/ng-bootstrap';
import { SharedTestingModule } from '@shared/shared-testing.module';
import { DataModule } from '../data.module';

const mockSearchData: BrowseSearchQuery = {
    search: {
        sources: [{ id: '1' }],
        episodes: [{ id: '2' }],
        agents: [{ id: '3' }],
        letters: [{ id: '4' }],
        gifts: [{ id: '5' }],
        locations: [{ id: '6' }],
    }
};

type MockQuery = { watch: MockedFunction<() => unknown> };

/** A watch() result whose valueChanges never emits, so page queries stay idle. */
const idleQueryRef = () => ({ valueChanges: new Subject<never>() });

describe('BrowseComponent', () => {
    let component: BrowseComponent;
    let fixture: ComponentFixture<BrowseComponent>;
    let mockSearchService: MockedObject<Pick<SearchService, "createSearch">>;
    let mockSearchQuery: MockQuery;
    let mockSourcesPageQuery: MockQuery;
    let mockEpisodesPageQuery: MockQuery;
    let mockAgentsPageQuery: MockQuery;
    let mockLettersPageQuery: MockQuery;
    let mockGiftsPageQuery: MockQuery;
    let mockLocationsPageQuery: MockQuery;
    let element: HTMLElement;

    beforeEach(async () => {
        mockSearchService = {
            createSearch: vi.fn().mockName("SearchService.createSearch")
        };
        mockSearchQuery = {
            watch: vi.fn().mockName("BrowseSearchGQL.watch")
        };
        mockSourcesPageQuery = {
            watch: vi.fn().mockName("BrowseSourcesPageGQL.watch")
        };
        mockEpisodesPageQuery = {
            watch: vi.fn().mockName("BrowseEpisodesPageGQL.watch")
        };
        mockAgentsPageQuery = {
            watch: vi.fn().mockName("BrowseAgentsPageGQL.watch")
        };
        mockLettersPageQuery = {
            watch: vi.fn().mockName("BrowseLettersPageGQL.watch")
        };
        mockGiftsPageQuery = {
            watch: vi.fn().mockName("BrowseGiftsPageGQL.watch")
        };
        mockLocationsPageQuery = {
            watch: vi.fn().mockName("BrowseLocationsPageGQL.watch")
        };

        await TestBed.configureTestingModule({
            imports: [DataModule, SharedTestingModule, NgbNavModule],
            providers: [
                { provide: SearchService, useValue: mockSearchService },
                { provide: BrowseSearchGQL, useValue: mockSearchQuery },
                { provide: BrowseSourcesPageGQL, useValue: mockSourcesPageQuery },
                { provide: BrowseEpisodesPageGQL, useValue: mockEpisodesPageQuery },
                { provide: BrowseAgentsPageGQL, useValue: mockAgentsPageQuery },
                { provide: BrowseLettersPageGQL, useValue: mockLettersPageQuery },
                { provide: BrowseGiftsPageGQL, useValue: mockGiftsPageQuery },
                { provide: BrowseLocationsPageGQL, useValue: mockLocationsPageQuery }
            ]
        }).compileComponents();

        // Setup default mock behavior
        mockSearchService.createSearch.mockReturnValue(of({
            loading: false,
            data: mockSearchData,
            error: null,
            searchInput: {
                searchTerm: '',
                labelIds: [],
            }
        }));

        // Setup page query mocks
        mockSourcesPageQuery.watch.mockReturnValue(idleQueryRef());
        mockEpisodesPageQuery.watch.mockReturnValue(idleQueryRef());
        mockAgentsPageQuery.watch.mockReturnValue(idleQueryRef());
        mockLettersPageQuery.watch.mockReturnValue(idleQueryRef());
        mockGiftsPageQuery.watch.mockReturnValue(idleQueryRef());
        mockLocationsPageQuery.watch.mockReturnValue(idleQueryRef());

        fixture = TestBed.createComponent(BrowseComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
        element = fixture.debugElement.nativeElement;
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('search form', () => {
        let form: HTMLElement;

        beforeEach(() => {
            form = element.getElementsByClassName('search-form').item(0) as HTMLElement;
        });

        it('should prevent default event and emit search', () => {
            const event = new Event('submit');
            vi.spyOn(event, 'preventDefault').mockReturnValue(undefined);

            vi.spyOn(component.formSubmit$, 'next').mockReturnValue(undefined);

            form.dispatchEvent(event);

            expect(event.preventDefault).toHaveBeenCalled();
            expect(component.formSubmit$.next).toHaveBeenCalled();
        });

        it('should bind to form values', () => {
            const input = form.getElementsByTagName('input').item(0) as HTMLInputElement;
            input.value = 'test';
            input.dispatchEvent(new Event('input'));

            expect(component.form.value.searchTerm).toBe('test');
        });
    });

    describe('searchResult$ observable', () => {
        it('should call createSearch with correct parameters', () => {
            const call = mockSearchService.createSearch.mock.calls[0];
            expect(call[0]).toBe(component.searchValue$);
            expect(call[1]).toBe(mockSearchQuery);
        });
    });

});
