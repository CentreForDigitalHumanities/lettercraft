import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Breadcrumb } from '@shared/breadcrumb/breadcrumb.component';
import { actionIcons, dataIcons } from '@shared/icons';
import { locationIcon } from '@shared/icons-utils';
import { ViewLocationGQL, ViewLocationQuery } from 'generated/graphql';
import { filter, map, Observable, switchMap } from 'rxjs';
import { entityDescriptionBreadcrumbs } from '../utils/breadcrumbs';
import { transformEpisode, transformSource } from '../browse/search-item/browse-list-item';

@Component({
    selector: 'lc-location-view',
    templateUrl: './location-view.component.html',
    styleUrls: ['./location-view.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class LocationViewComponent {
    id$: Observable<string> = this.route.params.pipe(
        map(params => params['id']),
    );
    data$ = this.id$.pipe(
        switchMap(id => this.query.watch({ variables: { id } }).valueChanges),
        filter(result => result.dataState === 'complete'),
        map(result => result.data),
    );

    dataIcons = dataIcons;
    actionIcons = actionIcons;
    locationIcon = locationIcon;

    transformSource = transformSource;
    transformEpisode = transformEpisode;

    constructor(
        private route: ActivatedRoute,
        private query: ViewLocationGQL
    ) { }

    makeBreadcrumbs(data: ViewLocationQuery): Breadcrumb[] {
        if (data.spaceDescription) {
            return entityDescriptionBreadcrumbs(data.spaceDescription);
        } else {
            return [
                { link: '/', label: 'Lettercraft' },
                { link: '/data', label: 'Data' },
                { link: '.', label: 'Not found' },
            ];
        }
    }
}
