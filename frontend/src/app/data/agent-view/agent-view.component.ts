import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Breadcrumb } from '@shared/breadcrumb/breadcrumb.component';
import { actionIcons, dataIcons } from '@shared/icons';
import { agentIcon } from '@shared/icons-utils';
import {
    Gender,
    SourceMention,
    ViewAgentGQL,
    ViewAgentQuery,
} from 'generated/graphql';
import { Observable, filter, map, switchMap } from 'rxjs';
import { entityDescriptionBreadcrumbs } from '../utils/breadcrumbs';
import { transformEpisode, transformSource } from '../browse/search-item/browse-list-item';

@Component({
    selector: 'lc-agent-view',
    templateUrl: './agent-view.component.html',
    styleUrls: ['./agent-view.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class AgentViewComponent {
    id$: Observable<string> = this.route.params.pipe(
        map(params => params['id']),
    );
    data$ = this.id$.pipe(
        switchMap((id) => this.query.watch({ variables: { id } }).valueChanges),
        filter(result => result.dataState === 'complete'),
        map((result) => result.data)
    );

    agentIcon = agentIcon;
    dataIcons = dataIcons;
    actionIcons = actionIcons;

    SourceMention = SourceMention;
    Gender = Gender;

    transformSource = transformSource;
    transformEpisode = transformEpisode;

    constructor(
        private route: ActivatedRoute,
        private query: ViewAgentGQL
    ) {}

    makeBreadcrumbs(data: ViewAgentQuery): Breadcrumb[] {
        return data.agentDescription
            ? entityDescriptionBreadcrumbs(data.agentDescription)
            : [
                  { link: "/", label: "Lettercraft" },
                  { link: "/data", label: "Data" },
                  { link: ".", label: "Not found" },
              ];
    }
}
