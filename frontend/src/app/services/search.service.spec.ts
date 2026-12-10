import { type MockedObject } from "vitest";
import { TestBed } from "@angular/core/testing";
import { SearchService, SearchState } from "./search.service";
import { Subject, throwError } from "rxjs";
import { NetworkStatus, ObservableQuery } from "@apollo/client/core";
import { Query as ApolloAngularQuery, QueryRef } from "apollo-angular";
import { BrowseSearchQuery, BrowseSearchQueryVariables } from "generated/graphql";

type CompleteResult = ObservableQuery.Result<BrowseSearchQuery, "complete">;
type MockQuery = MockedObject<ApolloAngularQuery<BrowseSearchQuery, BrowseSearchQueryVariables>>;
type MockQueryRef = MockedObject<QueryRef<BrowseSearchQuery, BrowseSearchQueryVariables>>;

const mockData: BrowseSearchQuery = {
    search: {
        sources: [],
        episodes: [],
        agents: [],
        letters: [],
        gifts: [],
        locations: [],
    }
};

function completeResult(data: BrowseSearchQuery, error?: CompleteResult["error"]): CompleteResult {
    const result: CompleteResult = {
        data,
        dataState: "complete",
        loading: false,
        networkStatus: NetworkStatus.ready,
        partial: false,
    };
    if (error) {
        result.error = error;
    }
    return result;
}

describe("SearchService", () => {
    let service: SearchService;
    let valueChanges$: Subject<CompleteResult>;
    let mockQuery: MockQuery;
    let mockQueryRef: MockQueryRef;

    beforeEach(() => {
        // Create mock QueryRef
        valueChanges$ = new Subject<CompleteResult>();
        mockQueryRef = {
            valueChanges: valueChanges$
        } as unknown as MockQueryRef;

        // Create mock Query
        mockQuery = {
            watch: vi.fn().mockName("ApolloAngularQuery.watch")
        } as unknown as MockQuery;
        mockQuery.watch.mockReturnValue(mockQueryRef);

        TestBed.configureTestingModule({});
        service = TestBed.inject(SearchService);
    });

    it("should be created", () => {
        expect(service).toBeTruthy();
    });

    describe('createSearch', () => {
        it('should emit loading state first, then success state', async () => {
            const searchInput: BrowseSearchQueryVariables = {
                searchTerm: 'test',
                labelIds: [],
            };

            const result = completeResult(mockData);

            const newSearch$ = new Subject<BrowseSearchQueryVariables>();
            const search$ = service.createSearch(newSearch$, mockQuery);

            const states: SearchState<BrowseSearchQuery>[] = [];
            search$.subscribe(state => {
                states.push(state);

                if (states.length === 2) {
                    // First emission: loading state.
                    expect(states[0].loading).toBe(true);
                    expect(states[0].data).toBe(null);
                    expect(states[0].error).toBe(null);
                    expect(states[0].searchInput).toEqual(searchInput);

                    // Second emission: success state.
                    expect(states[1].loading).toBe(false);
                    expect(states[1].data).toEqual(mockData);
                    expect(states[1].error).toBe(null);
                    expect(states[1].searchInput).toEqual(searchInput);

                    ;
                }
            });

            newSearch$.next(searchInput);
            valueChanges$.next(result);
        });

        it('should handle GraphQL errors in result', async () => {
            const searchInput: BrowseSearchQueryVariables = {
                searchTerm: 'test',
                labelIds: [],
            };

            const result = completeResult(mockData, {
                name: 'ApolloError',
                message: 'GraphQL Error 1, GraphQL Error 2',
            });

            const newSearch$ = new Subject<BrowseSearchQueryVariables>();
            const search$ = service.createSearch(newSearch$, mockQuery);

            const states: SearchState<BrowseSearchQuery>[] = [];
            search$.subscribe(state => {
                states.push(state);

                if (states.length === 2) {
                    // Second emission: error state.
                    expect(states[1].loading).toBe(false);
                    expect(states[1].data).toBe(null);
                    expect(states[1].error).toBe('GraphQL Error 1, GraphQL Error 2');
                    expect(states[1].searchInput).toEqual(searchInput);

                    ;
                }
            });

            newSearch$.next(searchInput);
            valueChanges$.next(result);
        });

        it('should handle error object in result', async () => {
            const searchInput: BrowseSearchQueryVariables = {
                searchTerm: 'test',
                labelIds: [],
            };

            const result = completeResult(mockData, {
                name: 'Error',
                message: 'Network Error',
            });

            const newSearch$ = new Subject<BrowseSearchQueryVariables>();
            const search$ = service.createSearch(newSearch$, mockQuery);

            const states: SearchState<BrowseSearchQuery>[] = [];
            search$.subscribe(state => {
                states.push(state);

                if (states.length === 2) {
                    expect(states[1].loading).toBe(false);
                    expect(states[1].data).toBe(null);
                    expect(states[1].error).toBe('Network Error');
                    expect(states[1].searchInput).toEqual(searchInput);

                    ;
                }
            });

            newSearch$.next(searchInput);
            valueChanges$.next(result);
        });

        it('should handle fetch errors', async () => {
            const searchInput: BrowseSearchQueryVariables = {
                searchTerm: 'test',
                labelIds: [],
            };

            const mockQueryRefWithError = {
                valueChanges: throwError(() => ({ message: 'Fetch failed' }))
            };

            mockQuery.watch.mockReturnValue(mockQueryRefWithError as unknown as MockQueryRef);

            const newSearch$ = new Subject<BrowseSearchQueryVariables>();
            const search$ = service.createSearch(newSearch$, mockQuery);

            const states: SearchState<BrowseSearchQuery>[] = [];
            search$.subscribe(state => {
                states.push(state);

                if (states.length === 2) {
                    expect(states[1].loading).toBe(false);
                    expect(states[1].data).toBe(null);
                    expect(states[1].error).toBe('Fetch failed');
                    expect(states[1].searchInput).toEqual(searchInput);

                    ;
                }
            });

            newSearch$.next(searchInput);
        });

        it('should handle fetch errors without message', async () => {
            const searchInput: BrowseSearchQueryVariables = {
                searchTerm: 'test',
                labelIds: [],
            };

            const mockQueryRefWithError = {
                valueChanges: throwError(() => ({}))
            };

            mockQuery.watch.mockReturnValue(mockQueryRefWithError as unknown as MockQueryRef);

            const newSearch$ = new Subject<BrowseSearchQueryVariables>();
            const search$ = service.createSearch(newSearch$, mockQuery);

            const states: SearchState<BrowseSearchQuery>[] = [];
            search$.subscribe(state => {
                states.push(state);

                if (states.length === 2) {
                    expect(states[1].loading).toBe(false);
                    expect(states[1].data).toBe(null);
                    expect(states[1].error).toBe('An error occurred while fetching data.');
                    expect(states[1].searchInput).toEqual(searchInput);

                    ;
                }
            });

            newSearch$.next(searchInput);
        });

        it('should handle multiple search requests sequentially', async () => {
            const searchInput1: BrowseSearchQueryVariables = {
                searchTerm: 'first',
                labelIds: [],
            };

            const searchInput2: BrowseSearchQueryVariables = {
                searchTerm: 'second',
                labelIds: [],
            };

            const result = completeResult(mockData);

            const newSearch$ = new Subject<BrowseSearchQueryVariables>();
            const search$ = service.createSearch(newSearch$, mockQuery);

            let emissionCount = 0;
            search$.subscribe(state => {
                emissionCount++;

                // First search: loading
                if (emissionCount === 1) {
                    expect(state.loading).toBe(true);
                    expect(state.searchInput).toEqual(searchInput1);
                }
                // First search: success
                else if (emissionCount === 2) {
                    expect(state.loading).toBe(false);
                    expect(state.searchInput).toEqual(searchInput1);
                }
                // Second search: loading
                else if (emissionCount === 3) {
                    expect(state.loading).toBe(true);
                    expect(state.searchInput).toEqual(searchInput2);
                }
                // Second search: success
                else if (emissionCount === 4) {
                    expect(state.loading).toBe(false);
                    expect(state.searchInput).toEqual(searchInput2);
                    ;
                }
            });

            newSearch$.next(searchInput1);
            valueChanges$.next(result);
            newSearch$.next(searchInput2);
            valueChanges$.next(result);
        });
    });
});
