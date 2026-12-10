import { Component, OnDestroy, OnInit, ChangeDetectionStrategy, DestroyRef } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormControl, FormGroup } from "@angular/forms";
import { ToastService } from "@services/toast.service";
import {
    DataEntryEpisodeCategoriesGQL,
    DataEntryEpisodeContentsGQL,
    DataEntryUpdateEpisodeGQL,
    DataEntryUpdateEpisodeMutation,
} from "generated/graphql";
import {
    debounceTime,
    distinctUntilChanged,
    filter,
    map,
    Observable,
    share,
    shareReplay,
    switchMap,
    withLatestFrom,
} from "rxjs";
import { FormService } from "../../shared/form.service";
import { formStatusSubject } from "../../shared/utils";
import { MultiselectOption } from "../../shared/multiselect/multiselect.component";
import { isEqual } from "underscore";
import { Apollo } from "apollo-angular";

@Component({
    selector: "lc-episode-contents-form",
    templateUrl: "./episode-contents-form.component.html",
    styleUrls: ["./episode-contents-form.component.scss"],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class EpisodeContentsFormComponent implements OnInit, OnDestroy {
    private id$: Observable<string> = this.formService.id$;

    private episode$ = this.id$.pipe(
        switchMap((id) => this.episodeQuery.watch({ variables: { id } }).valueChanges),
        filter(result => result.dataState === "complete"),
        map((result) => result.data?.episode ?? null),
        shareReplay(1)
    );

    public form = new FormGroup({
        summary: new FormControl<string>("", {
            nonNullable: true,
            updateOn: "blur",
        }),
        designators: new FormControl<string[]>([], { nonNullable: true }),
        categories: new FormControl<string[]>([], {
            nonNullable: true,
        }),
    });

    public episodeCategories$: Observable<MultiselectOption[]> =
        this.episodeCategoriesQuery.fetch().pipe(
            map((result) => {
                const categories = result.data?.episodeCategories ?? [];
                return categories.map((category) => ({
                    value: category.id,
                    label: category.name,
                    description: category.description,
                }));
            })
        );

    private formName = "contents";
    private status$ = formStatusSubject();

    constructor(
        private destroyRef: DestroyRef,
        private formService: FormService,
        private toastService: ToastService,
        private episodeQuery: DataEntryEpisodeContentsGQL,
        private episodeCategoriesQuery: DataEntryEpisodeCategoriesGQL,
        private updateEpisode: DataEntryUpdateEpisodeGQL
    ) { }

    ngOnInit(): void {
        this.formService.attachForm(this.formName, this.status$);

        this.episode$
            .pipe(
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe((episode) => {
                if (!episode) {
                    return;
                }
                this.form.patchValue(
                    {
                        summary: episode.summary,
                        designators: episode.designators,
                        categories: episode.categories.map((c) => c.id),
                    }
                );
            });

        this.form.statusChanges
            .pipe(
                filter((status) => status == "INVALID"),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(() => this.status$.next("invalid"));

        const validFormSubmission$ = this.episode$.pipe(
            switchMap(() =>
                this.form.valueChanges.pipe(
                    map(() => this.form.getRawValue()),
                    distinctUntilChanged((prev, curr) => isEqual(prev, curr)),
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
                switchMap(([episode, id]) =>
                    this.updateEpisode.mutate({
                        variables: {
                            episodeData: {
                                id,
                                ...episode,
                            }
                        },
                        refetchQueries: [this.episodeQuery.document],
                    })
                )
            )
            .subscribe((result) => this.onMutationResult(result));
    }

    ngOnDestroy(): void {
        this.formService.detachForm(this.formName);
    }

    private onMutationResult(
        result: Apollo.MutateResult<DataEntryUpdateEpisodeMutation>
    ): void {
        const errors = result.data?.updateEpisode?.errors;
        if (errors && errors.length > 0) {
            this.status$.next("error");
            this.toastService.show({
                body: errors.map((error) => error.messages).join("\n"),
                type: "danger",
                header: "Update failed",
            });
        } else {
            this.status$.next("saved");
        }
    }
}
