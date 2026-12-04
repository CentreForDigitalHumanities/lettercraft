import { Component, DestroyRef, OnDestroy, OnInit, ChangeDetectionStrategy } from "@angular/core";
import { FormService } from "../../shared/form.service";
import {
    DataEntryAgentHistoricalPersonGQL,
    DataEntryHistoricalPersonsGQL,
    DataEntryUpdateAgentGQL,
    DataEntryUpdateAgentMutation,
} from "generated/graphql";
import {
    debounceTime,
    filter,
    map,
    Observable,
    share,
    switchMap,
    withLatestFrom,
} from "rxjs";
import { FormControl, FormGroup } from "@angular/forms";
import { formStatusSubject } from "../../shared/utils";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { MultiselectOption } from "../../shared/multiselect/multiselect.component";
import { Apollo } from "apollo-angular";
import { ToastService } from "@services/toast.service";

interface HistoricalPerson {
    describes: string[];
}

type HistoricalPersonForm = {
    [key in keyof HistoricalPerson]: FormControl<string[]>;
};

@Component({
    selector: "lc-agent-historical-person-form",
    templateUrl: "./agent-historical-person-form.component.html",
    styleUrls: ["./agent-historical-person-form.component.scss"],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class AgentHistoricalPersonFormComponent implements OnInit, OnDestroy {
    private id$ = this.formService.id$;

    private agent$ = this.id$.pipe(
        switchMap((id) => this.agentQuery.watch({ variables: { id } }).valueChanges),
        filter((result) => result.dataState === "complete"),
        map((result) => result.data.agentDescription),
        share()
    );

    public historicalPersonOptions$: Observable<MultiselectOption[]> =
        this.historicalPersonsQuery.fetch().pipe(
            map((result) => result.data?.historicalPersons),
            map((persons) =>
                persons?.map(({ id, name }) => ({
                    value: id,
                    label: name,
                })) ?? []
            )
        );

    public isGroup?: boolean;

    public form = new FormGroup<HistoricalPersonForm>({
        describes: new FormControl<string[]>([], { nonNullable: true }),
    });

    private formName = "historicalPersons";
    private status$ = formStatusSubject();

    constructor(
        private destroyRef: DestroyRef,
        private formService: FormService,
        private toastService: ToastService,
        private agentQuery: DataEntryAgentHistoricalPersonGQL,
        private historicalPersonsQuery: DataEntryHistoricalPersonsGQL,
        private updateAgent: DataEntryUpdateAgentGQL
    ) { }

    ngOnInit(): void {
        this.formService.attachForm(this.formName, this.status$);

        this.agent$
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((agent) => {
                if (!agent) {
                    return;
                }
                this.isGroup = agent.isGroup;
                const historicalPersonIds = agent.describes.map(
                    (person) => person.id
                );
                this.form.patchValue({ describes: historicalPersonIds });
            });

        this.form.statusChanges
            .pipe(
                filter((status) => status === "INVALID"),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(() => this.status$.next("invalid"));

        const validFormSubmission$ = this.agent$.pipe(
            switchMap(() =>
                this.form.valueChanges.pipe(
                    map(() => this.form.getRawValue()),
                    filter(() => this.form.valid)
                )
            ),
            debounceTime(300),
            share()
        );

        validFormSubmission$
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => this.status$.next("loading"));

        validFormSubmission$
            .pipe(
                withLatestFrom(this.id$),
                switchMap(([agent, id]) => this.performMutation(agent, id)),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe((result) => this.onMutationResult(result));
    }

    ngOnDestroy(): void {
        this.formService.detachForm(this.formName);
    }

    private performMutation(
        form: HistoricalPerson,
        id: string
    ): Observable<Apollo.MutateResult<DataEntryUpdateAgentMutation>> {
        return this.updateAgent.mutate({
            variables: {
                input: {
                    id,
                    describes: form.describes,
                },
            },
            // Refetch the form with the isGroup control to update validation.
            refetchQueries: ["DataEntryAgentIdentification"],
        });
    }

    private onMutationResult(
        result: Apollo.MutateResult<DataEntryUpdateAgentMutation>
    ): void {
        const errors = result.data?.updateAgent?.errors;
        if (errors && errors.length > 0) {
            this.status$.next("error");
            this.toastService.show({
                body: errors.map((error) => error.messages).join("\n"),
                type: "danger",
                header: "Update failed",
            });
        }
        this.status$.next("saved");
    }
}
