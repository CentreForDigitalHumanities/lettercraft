import { Component, DestroyRef, OnDestroy, OnInit, ChangeDetectionStrategy } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormGroup, FormControl, Validators } from "@angular/forms";
import { ApolloCache } from "@apollo/client/core";
import { ToastService } from "@services/toast.service";
import { Apollo } from "apollo-angular";
import {
    DataEntryGiftIdentificationGQL,
    DataEntryUpdateGiftGQL,
    DataEntryUpdateGiftMutation,
    GiftDescriptionType,
} from "generated/graphql";
import {
    map,
    switchMap,
    shareReplay,
    filter,
    debounceTime,
    withLatestFrom,
    Observable,
    BehaviorSubject,
    share,
} from "rxjs";
import { FormStatus } from "../../shared/types";
import { FormService } from "../../shared/form.service";
import { listWithQuotes, nameExamples } from "../../shared/utils";

interface GiftIdentification {
    name: string;
    description: string;
}

type GiftIdentificationForm = {
    [key in keyof GiftIdentification]: FormControl<string>;
};

@Component({
    selector: "lc-gift-identification-form",
    templateUrl: "./gift-identification-form.component.html",
    styleUrls: ["./gift-identification-form.component.scss"],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class GiftIdentificationFormComponent implements OnInit, OnDestroy {
    private id$ = this.formService.id$;

    public gift$ = this.id$.pipe(
        switchMap((id) => this.giftQuery.watch({ variables: { id } }).valueChanges),
        filter((result) => result.dataState === "complete"),
        map((result) => result.data.giftDescription),
        shareReplay(1)
    );

    public form = new FormGroup<GiftIdentificationForm>({
        name: new FormControl("", {
            validators: [Validators.required],
            nonNullable: true,
            updateOn: 'blur',
        }),
        description: new FormControl("", {
            nonNullable: true,
            updateOn: 'blur',
        }),
    });

    public nameExamples = listWithQuotes(nameExamples['gift']);

    private formName = "identification";
    private status$ = new BehaviorSubject<FormStatus>("idle");

    constructor(
        private destroyRef: DestroyRef,
        private formService: FormService,
        private toastService: ToastService,
        private giftQuery: DataEntryGiftIdentificationGQL,
        private updateGift: DataEntryUpdateGiftGQL
    ) { }

    ngOnInit(): void {
        this.formService.attachForm(this.formName, this.status$);

        this.gift$
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(this.updateFormData.bind(this));

        this.form.statusChanges
            .pipe(
                filter((status) => status == "INVALID"),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(() => this.status$.next("invalid"));

        const validFormSubmission$ = this.gift$.pipe(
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
                switchMap(([gift, id]) => this.performMutation(gift, id)),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe((result) => this.onMutationResult(result));
    }

    ngOnDestroy(): void {
        this.formService.detachForm(this.formName);
    }

    private updateFormData(gift: Partial<GiftDescriptionType> | null | undefined) {
        if (!gift) {
            return;
        }
        this.form.patchValue(gift, {
            emitEvent: false,
            onlySelf: true,
        });
    }

    private performMutation(
        gift: GiftIdentification,
        id: string
    ): Observable<Apollo.MutateResult<DataEntryUpdateGiftMutation>> {
        return this.updateGift.mutate({
            variables: {
                giftData: {
                    ...gift,
                    id,
                },
            },
            update: (cache) => this.updateCache(cache, id),
        });
    }

    private onMutationResult(
        result: Apollo.MutateResult<DataEntryUpdateGiftMutation>
    ): void {
        const errors = result.data?.updateGift?.errors;
        if (errors && errors.length > 0) {
            this.status$.next("error");
            this.toastService.show({
                body: errors.map((e) => e.messages).join("\n"),
                type: "danger",
                header: "Update failed",
            });
        }
        this.status$.next("saved");
    }

    private updateCache(cache: ApolloCache, id: string): void {
        const identified = cache.identify({
            __typename: "GiftDescriptionType",
            id,
        });
        cache.evict({ id: identified });
        cache.gc();
    }
}
