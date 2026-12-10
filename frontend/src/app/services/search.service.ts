import { Injectable } from "@angular/core";
import { ObservableQuery } from "@apollo/client/core";
import { Query as ApolloAngularQuery } from "apollo-angular";
import { BrowseSearchQuery, BrowseSearchQueryVariables } from "generated/graphql";
import {
    Observable,
    of,
    concat,
    filter,
    map,
    switchMap,
    catchError,
} from "rxjs";

export interface SearchState<T> {
    loading: boolean;
    data: T | null;
    error: string | null;
    searchInput: BrowseSearchQueryVariables;
}

@Injectable({
    providedIn: "root",
})
export class SearchService {
    /**
     * Creates a reactive search observable that performs a GraphQL query.
     * The query must accept a `search` variable of type `string | null`.
     * The search emits a loading state before the query is executed.
     *
     * This guarantees that a loading state of true is always emitted first,
     * and that it is terminated by the query result (either success or error).
     */
    public createSearch(
        newSearch$: Observable<BrowseSearchQueryVariables>,
        query: ApolloAngularQuery<BrowseSearchQuery, BrowseSearchQueryVariables>
    ): Observable<SearchState<BrowseSearchQuery>> {
        return newSearch$.pipe(
            switchMap((input) => {
                const query$ = query
                    .watch({ variables: input })
                    .valueChanges.pipe(
                        filter(
                            (result): result is ObservableQuery.Result<BrowseSearchQuery, "complete"> =>
                                result.dataState === "complete"
                        ),
                        map((result) =>
                            this.handleApolloResult<BrowseSearchQuery>(result, input)
                        ),
                        catchError((error) =>
                            this.handleFetchError<BrowseSearchQuery>(error, input)
                        )
                    );

                const loadingState: SearchState<BrowseSearchQuery> = {
                    loading: true,
                    data: null,
                    error: null,
                    searchInput: input,
                };

                return concat(of(loadingState), query$);
            })
        );
    }

    private handleApolloResult<T>(
        result: ObservableQuery.Result<T, "complete">,
        searchInput: BrowseSearchQueryVariables,
    ): SearchState<T> {
        const errorMessage = this.handleApolloError(result);
        if (errorMessage) {
            return {
                loading: false,
                data: null,
                error: errorMessage,
                searchInput,
            };
        }
        return {
            loading: false,
            data: result.data || null,
            error: null,
            searchInput,
        };
    }

    private handleApolloError<T>(result: ObservableQuery.Result<T>): string | null {
        if (result.error) {
            return result.error.message;
        }
        return null;
    }

    private handleFetchError<T>(
        error: { message?: string; },
        searchInput: BrowseSearchQueryVariables,
    ): Observable<SearchState<T>> {
        return of({
            loading: false,
            data: null,
            error: error.message || "An error occurred while fetching data.",
            searchInput,
        });
    }
}
