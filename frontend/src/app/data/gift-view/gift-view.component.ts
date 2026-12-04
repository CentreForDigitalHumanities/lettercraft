import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Breadcrumb } from '@shared/breadcrumb/breadcrumb.component';
import { actionIcons, dataIcons } from '@shared/icons';
import { ViewGiftGQL, ViewGiftQuery } from 'generated/graphql';
import { filter, map, Observable, switchMap } from 'rxjs';
import { entityDescriptionBreadcrumbs } from '../utils/breadcrumbs';
import { transformEpisode, transformSource } from '../browse/search-item/browse-list-item';

@Component({
    selector: 'lc-gift-view',
    templateUrl: './gift-view.component.html',
    styleUrls: ['./gift-view.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class GiftViewComponent {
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

    transformSource = transformSource;
    transformEpisode = transformEpisode;

    constructor(
        private route: ActivatedRoute,
        private query: ViewGiftGQL
    ) { }

    makeBreadcrumbs(data: ViewGiftQuery): Breadcrumb[] {
        return data.giftDescription
            ? entityDescriptionBreadcrumbs(data.giftDescription)
            : [
                { link: "/", label: "Lettercraft" },
                { link: "/data", label: "Data" },
                { link: ".", label: "Not found" },
            ];
    }
}
