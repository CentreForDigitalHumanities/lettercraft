import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Breadcrumb } from '@shared/breadcrumb/breadcrumb.component';
import { actionIcons, dataIcons } from '@shared/icons';
import { agentIcon, locationIcon } from '@shared/icons-utils';
import { ViewEpisodeGQL, ViewEpisodeQuery } from 'generated/graphql';
import { filter, map, Observable, switchMap } from 'rxjs';
import { entityDescriptionBreadcrumbs } from '../utils/breadcrumbs';
import { transformAgent, transformGift, transformLetter, transformLocation, transformSource } from '../browse/search-item/browse-list-item';
import _ from 'underscore';

type QueriedEpisode = NonNullable<ViewEpisodeQuery["episode"]>;

type EpisodeObject = QueriedEpisode["letters"][number] | QueriedEpisode["gifts"][number];

@Component({
    selector: 'lc-episode-view',
    templateUrl: './episode-view.component.html',
    styleUrls: ['./episode-view.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class EpisodeViewComponent {
    id$: Observable<string> = this.route.params.pipe(
        map((params) => params['id'])
    );
    data$ = this.id$.pipe(
        switchMap((id) => this.query.watch({ variables: { id } }).valueChanges),
        filter(result => result.dataState === 'complete'),
        map((result) => result.data)
    );

    dataIcons = dataIcons;
    actionIcons = actionIcons;
    agentIcon = agentIcon;
    locationIcon = locationIcon;

    transformSource = transformSource;
    transformAgent = transformAgent;
    transformLetter = transformLetter;
    transformGift = transformGift;
    transformLocation = transformLocation;

    constructor(
        private route: ActivatedRoute,
        private query: ViewEpisodeGQL
    ) { }

    makeBreadcrumbs(data: ViewEpisodeQuery): Breadcrumb[] {
        if (!data.episode) {
            return [];
        }
        return entityDescriptionBreadcrumbs(data.episode);
    }

    episodeObjects(episode: ViewEpisodeQuery["episode"]): EpisodeObject[] {
        return episode ? [...episode.letters, ...episode.gifts] : [];
    }
}
