import { inject } from "@angular/core";
import { ActivatedRouteSnapshot, Params, ResolveFn } from "@angular/router";
import { OperationVariables } from "@apollo/client/core";
import { Apollo, gql, TypedDocumentNode } from "apollo-angular";
import { CaseStudyTitleQueryQuery, EpisodeTitleQueryQuery, EpisodeTitleQueryQueryVariables, SourceTitleQueryQuery, SourceTitleQueryQueryVariables } from "generated/graphql";
import { filter, map } from "rxjs";
import _ from "underscore";

export const SITE_NAME = 'Lettercraft';
export const pageTitle = (name: string) => `${name} - ${SITE_NAME}`;

/**
 * Create a resolver function that relies on a GraphQL query
 *
 * @param queryFromParams returns a GraphQL query based on the route parameters
 * @param titleFromData transforms the result of the query into a string
 * @param watchChanges whether to keep watching the query for changes
 * @returns a ResolverFn to resolve the title based on the query results
 */
const queryTitleResolver = <QueryData, QueryVariables extends OperationVariables>(
    queryFromParams: (params: Params) => TypedDocumentNode<QueryData, QueryVariables>,
    titleFromData: (data: QueryData) => string,
    variables: QueryVariables,
    watchChanges = false,
): ResolveFn<string> => {
    return (route: ActivatedRouteSnapshot) => {
        const query = queryFromParams(route.params);
        const apollo = inject(Apollo);

        const query$ = watchChanges
            ? apollo.watchQuery({ query, variables }).valueChanges.pipe(
                filter((result) => result.dataState === 'complete'),
                map((result) => result.data),
            )
            : apollo.query({ query, variables }).pipe(
                map((result) => result.data),
                filter((data): data is QueryData => data !== undefined),
            );

        return query$.pipe(
            map(titleFromData),
            map(pageTitle),
        );
    };
};


const sourceTitleQuery = (params: Params) => gql<SourceTitleQueryQuery, SourceTitleQueryQueryVariables>(`
    query SourceTitleQuery($editable: Boolean!) {
        source(id: "${params['id']}", editable: $editable) {
            id
            name
        }
}`);

const sourceFormTitle = (data: SourceTitleQueryQuery) => `Edit ${data.source?.name}`;

export const sourceFormTitleResolver = queryTitleResolver(
    sourceTitleQuery, sourceFormTitle, { editable: true }, false
);

const episodeTitleQuery = (params: Params) => gql<EpisodeTitleQueryQuery, EpisodeTitleQueryQueryVariables>(`
    query EpisodeTitleQuery($editable: Boolean!) {
        episode(id: "${params['id']}", editable: $editable) {
            id
            name
            source { id, name }
        }
    }`);

const episodeFormTitle = (data: EpisodeTitleQueryQuery) =>
    `Edit ${data.episode?.name} (${data.episode?.source.name})`;

export const episodeFormTitleResolver = queryTitleResolver(
    episodeTitleQuery, episodeFormTitle, { editable: true }, false
);

type EntityDescriptionTitleQueryData<Key extends string> =
    Record<Key, { name: string, source: { name: string; }; }>;

type AgentTitleQueryData = EntityDescriptionTitleQueryData<'agentDescription'>;

const agentTitleQuery = (params: Params) => gql<AgentTitleQueryData, unknown>(`
    query AgentTitleQuery($editable: Boolean!) {
        agentDescription(id: "${params['id']}", editable: $editable) {
            id
            name
            source { id, name }
        }
    }`
);

const entityDescriptionFormTitle = <Key extends string>(
    data: EntityDescriptionTitleQueryData<Key>
) => {
    const key = _.first(_.without(_.keys(data), '__typename')) as Key;
    const entity = data[key];
    if (entity) {
        return `Edit ${entity.name} (${entity.source.name})`;
    } else {
        return 'Not found';
    }
};

export const agentFormTitleResolver = queryTitleResolver(
    agentTitleQuery, entityDescriptionFormTitle, { editable: true }, true
);

type LetterTitleQueryData = EntityDescriptionTitleQueryData<'letterDescription'>;

const letterTitleQuery = (params: Params) => gql<LetterTitleQueryData, unknown>(`
    query LetterTitleQuery($editable: Boolean!) {
        letterDescription(id: "${params['id']}", editable: $editable) {
            id
            name
            source { id, name }
        }
    }`
);

export const letterFormTitleResolver = queryTitleResolver(
    letterTitleQuery, entityDescriptionFormTitle, { editable: true }, true
);


type GiftTitleQueryData = EntityDescriptionTitleQueryData<'giftDescription'>;

const giftTitleQuery = (params: Params) => gql<GiftTitleQueryData, unknown>(`
    query GiftTitleQuery($editable: Boolean!) {
        giftDescription(id: "${params['id']}", editable: $editable) {
            id
            name
            source { id, name }
        }
    }`
);


export const giftFormTitleResolver = queryTitleResolver(
    giftTitleQuery, entityDescriptionFormTitle, { editable: true }, true
);

type SpaceTitleQueryData = EntityDescriptionTitleQueryData<'spaceDescription'>;

const spaceTitleQuery = (params: Params) => gql<SpaceTitleQueryData, unknown>(`
    query SpaceTitleQuery($editable: Boolean!) {
        spaceDescription(id: "${params['id']}", editable: $editable) {
            id
            name
            source { id, name }
        }
    }`
);

export const spaceFormTitleResolver = queryTitleResolver(
    spaceTitleQuery, entityDescriptionFormTitle, { editable: true }, true
);

const agentViewTitle = (data: AgentTitleQueryData): string =>
    `${data.agentDescription?.name} (${data.agentDescription?.source.name})`;

export const agentViewTitleResolver = queryTitleResolver(
    agentTitleQuery, agentViewTitle, { editable: false }, false
);

const locationViewTitle = (data: SpaceTitleQueryData): string =>
    `${data.spaceDescription?.name} (${data.spaceDescription?.source.name})`;

export const locationViewTitleResolver = queryTitleResolver(
    spaceTitleQuery, locationViewTitle, { editable: false }, false
);

const letterViewTitle = (data: LetterTitleQueryData): string =>
    `${data.letterDescription?.name} (${data.letterDescription?.source.name})`;

export const letterViewTitleResolver = queryTitleResolver(
    letterTitleQuery, letterViewTitle, { editable: false }, false
);

const giftViewTitle = (data: GiftTitleQueryData): string =>
    `${data.giftDescription?.name} (${data.giftDescription?.source.name})`;

export const giftViewTitleResolver = queryTitleResolver(
    giftTitleQuery, giftViewTitle, { editable: false }, false
);

const sourceViewTitle = (data: SourceTitleQueryQuery) => `${data.source?.name}`;

export const sourceViewTitleResolver = queryTitleResolver(
    sourceTitleQuery, sourceViewTitle, { editable: false }, false
);

const episodeViewTitle = (data: EpisodeTitleQueryQuery) =>
    `${data.episode?.name} (${data.episode?.source.name})`;

export const episodeViewTitleResolver = queryTitleResolver(
    episodeTitleQuery, episodeViewTitle, { editable: false }, false
);

const caseStudyTitleQuery = (params: Params) => gql<CaseStudyTitleQueryQuery, unknown>(`
    query CaseStudyTitleQuery {
        caseStudy(id: "${params['id']}") {
            id
            name
        }
    }`
);

const caseStudyViewTitle = (data: CaseStudyTitleQueryQuery) =>
    data.caseStudy?.name || '';

export const caseStudyViewTitleResolver = queryTitleResolver(
    caseStudyTitleQuery, caseStudyViewTitle, {},
);
