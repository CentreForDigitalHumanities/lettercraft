import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Breadcrumb } from '@shared/breadcrumb/breadcrumb.component';
import { actionIcons, dataIcons } from '@shared/icons';
import { DataEntryAgentGQL, DataEntryAgentQuery } from 'generated/graphql';
import { filter, map, Observable, switchMap } from 'rxjs';
import { FormService } from '../shared/form.service';
import { agentIcon } from '@shared/icons-utils';

@Component({
    selector: 'lc-agent-form',
    templateUrl: './agent-form.component.html',
    styleUrls: ['./agent-form.component.scss'],
    providers: [FormService],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class AgentFormComponent {
    id$: Observable<string> = this.formService.id$;
    data$: Observable<DataEntryAgentQuery>;

    dataIcons = dataIcons;
    actionIcons = actionIcons;
    agentIcon = agentIcon;

    status$ = this.formService.status$;

    constructor(
        private agentQuery: DataEntryAgentGQL,
        private formService: FormService,
    ) {
        this.data$ = this.id$.pipe(
            switchMap(id => this.agentQuery.watch({ variables: { id } }).valueChanges),
            filter((result) => result.dataState === 'complete'),
            map(result => result.data),
        );
    }

    sourceLink(data: DataEntryAgentQuery): string[] | undefined {
        if (data.agentDescription?.source) {
            return ['/data-entry', 'sources', data.agentDescription.source.id];
        }
        return undefined;
    }

    getBreadcrumbs(data: DataEntryAgentQuery): Breadcrumb[] {
        if (data.agentDescription) {
            return [
                { link: '/', label: 'Lettercraft' },
                { link: '/data-entry', label: 'Data entry' },
                {
                    link: `/data-entry/sources/${data.agentDescription.source.id}`,
                    label: data.agentDescription.source.name
                },
                {
                    link: `/data-entry/agents/${data.agentDescription.id}`,
                    label: data.agentDescription.name
                },
            ];
        } else {
            return [
                { link: '/', label: 'Lettercraft' },
                { link: '/data-entry', label: 'Data entry' },
                { link: '', label: 'Agent not found' }
            ];
        }
    }
}
