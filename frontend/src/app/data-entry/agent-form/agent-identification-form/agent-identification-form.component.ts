import { Component, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ToastService } from '@services/toast.service';
import {
    DataEntryAgentIdentificationGQL, DataEntryAgentIdentificationQuery,
    DataEntryUpdateAgentGQL, DataEntryUpdateAgentMutation, UpdateAgentInput
} from 'generated/graphql';
import {
    map, switchMap, filter, debounceTime, withLatestFrom, Observable,
    distinctUntilChanged,
    tap,
    BehaviorSubject,
    skip
} from 'rxjs';
import _ from 'underscore';
import { FormService } from '../../shared/form.service';
import { FormStatus } from '../../shared/types';
import { listWithQuotes, nameExamples } from '../../shared/utils';
import { isGroupValidator } from '../validators/validators';
import { Apollo } from 'apollo-angular';

interface FormData {
    name: string;
    description: string;
    isGroup: boolean;
}

@Component({
    selector: 'lc-agent-identification-form',
    templateUrl: './agent-identification-form.component.html',
    styleUrls: ['./agent-identification-form.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class AgentIdentificationFormComponent implements OnDestroy {
    form = new FormGroup({
        name: new FormControl<string>('', {
            nonNullable: true,
            updateOn: 'blur',
            validators: [Validators.required]
        }),
        description: new FormControl<string>('', {
            nonNullable: true,
            updateOn: 'blur',
        }),
        isGroup: new FormControl<boolean>(false, { nonNullable: true }),
        numberOfHistoricalPersons: new FormControl<number>(0, { nonNullable: true }),
    }, {
        validators: [isGroupValidator()]
    });

    status$ = new BehaviorSubject<FormStatus>('idle');

    nameExamples = listWithQuotes(nameExamples['agent']);

    private id$ = this.formService.id$;
    private formName = 'identification';

    constructor(
        private agentQuery: DataEntryAgentIdentificationGQL,
        private agentMutation: DataEntryUpdateAgentGQL,
        private toastService: ToastService,
        private formService: FormService,
    ) {
        this.formService.attachForm(this.formName, this.status$);

        this.id$.pipe(
            switchMap(id => this.agentQuery.watch({ variables: { id } }).valueChanges),
            filter(result => result.dataState === "complete"),
            map(result => result.data.agentDescription),
            takeUntilDestroyed(),
        ).subscribe(this.updateFormData.bind(this));


        this.form.statusChanges.pipe(
            filter(status => status == 'INVALID'),
            takeUntilDestroyed(),
        ).subscribe(() => this.status$.next('invalid'));

        this.form.valueChanges.pipe(
            debounceTime(500),
            distinctUntilChanged(_.isEqual),
            skip(1),
            filter(this.isValid.bind(this)),
            tap(() => this.status$.next('loading')),
            withLatestFrom(this.id$),
            map(this.toMutationInput),
            switchMap(this.makeMutation.bind(this)),
            takeUntilDestroyed(),
        ).subscribe(this.onMutationResult.bind(this));
    }

    ngOnDestroy(): void {
        this.formService.detachForm(this.formName);
    }

    updateFormData(agentDescription: DataEntryAgentIdentificationQuery['agentDescription']) {
        this.form.setValue({
            name: agentDescription?.name || '',
            description: agentDescription?.description || '',
            isGroup: agentDescription?.isGroup || false,
            numberOfHistoricalPersons: agentDescription?.describes.length || 0,
        });
    }

    private isValid(): boolean {
        this.form.updateValueAndValidity();
        return this.form.valid;
    }

    private toMutationInput([data, id]: [Partial<FormData>, string]): UpdateAgentInput {
        return {
            id,
            name: data.name,
            description: data.description,
            isGroup: data.isGroup,
        };
    }

    private makeMutation(input: UpdateAgentInput):
        Observable<Apollo.MutateResult<DataEntryUpdateAgentMutation>> {
        return this.agentMutation.mutate({
            variables: { input },
            errorPolicy: 'all',
            refetchQueries: [
                'DataEntryAgent',
                'DataEntryAgentIdentification',
                'DataEntryAgentDescription'
            ],
        });
    }

    private onMutationResult(result: Apollo.MutateResult<DataEntryUpdateAgentMutation>): void {
        if (result.error) {
            this.status$.next('error');
            this.toastService.show({
                type: 'danger',
                header: 'Failed to save form',
                body: result.error.message,
            });
        } else if (result.data?.updateAgent?.errors.length) {
            this.status$.next('error');
            const errors = result.data.updateAgent.errors;
            const messages = errors.map(error => `${error.field}: ${error.messages.join('\n')}`);
            this.toastService.show({
                type: 'danger',
                header: 'Failed to save form',
                body: messages.join('\n\n'),
            });
        } else {
            this.status$.next('saved');
        }
    }

}
