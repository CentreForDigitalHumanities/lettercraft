import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Breadcrumb } from '@shared/breadcrumb/breadcrumb.component';
import { actionIcons, dataIcons } from '@shared/icons';
import { ViewLetterGQL, ViewLetterQuery } from 'generated/graphql';
import { filter, map, Observable, switchMap } from 'rxjs';
import { entityDescriptionBreadcrumbs } from '../utils/breadcrumbs';
import { transformEpisode, transformSource } from '../browse/search-item/browse-list-item';

@Component({
    selector: 'lc-letter-view',
    templateUrl: './letter-view.component.html',
    styleUrls: ['./letter-view.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class LetterViewComponent {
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
        private query: ViewLetterGQL
    ) { }

    makeBreadcrumbs(data: ViewLetterQuery): Breadcrumb[] {
        return data.letterDescription
            ? entityDescriptionBreadcrumbs(data.letterDescription)
            : [
                { link: "/", label: "Lettercraft" },
                { link: "/data", label: "Data" },
                { link: ".", label: "Not found" },
            ];
    }
}
