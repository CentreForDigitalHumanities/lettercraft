import { Component, DestroyRef, ChangeDetectionStrategy } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Router } from "@angular/router";
import { ApolloCache } from "@apollo/client/core";
import { ModalService } from "@services/modal.service";
import { ToastService } from "@services/toast.service";
import { actionIcons, dataIcons } from "@shared/icons";
import {
    DataEntryDeleteEpisodeGQL,
    DataEntryDeleteEpisodeMutation,
    DataEntryEpisodeFormGQL,
    DataEntryEpisodeFormQuery,
    Entity,
} from "generated/graphql";
import { filter, map, share, switchMap } from "rxjs";
import { FormService } from "../shared/form.service";
import { Apollo } from "apollo-angular";
import { Breadcrumb } from "@shared/breadcrumb/breadcrumb.component";

type QueriedEpisode = NonNullable<DataEntryEpisodeFormQuery["episode"]>;

@Component({
    selector: "lc-episode",
    templateUrl: "./episode-form.component.html",
    styleUrls: ["./episode-form.component.scss"],
    providers: [FormService],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class EpisodeFormComponent {
    Entity = Entity;

    public id$ = this.formService.id$;

    public data$ = this.id$.pipe(
        switchMap((id) => this.episodeQuery.watch({ variables: { id } }).valueChanges),
        filter((result) => result.dataState === "complete"),
        map((result) => result.data),
        share()
    );

    public status$ = this.formService.status$;

    public dataIcons = dataIcons;
    public actionIcons = actionIcons;

    public deletingInProgress = false;

    constructor(
        private destroyRef: DestroyRef,
        private formService: FormService,
        private router: Router,
        private toastService: ToastService,
        private modalService: ModalService,
        private episodeQuery: DataEntryEpisodeFormGQL,
        private deleteEpisode: DataEntryDeleteEpisodeGQL
    ) { }

    public getBreadcrumbs(data: DataEntryEpisodeFormQuery): Breadcrumb[] {
        if (!data.episode) {
            return [];
        }
        return [
            { link: "/", label: "Lettercraft" },
            { link: "/data-entry", label: "Data entry" },
            {
                link: `/data-entry/sources/${data.episode.source.id}`,
                label: data.episode.source.name,
            },
            {
                link: `/data-entry/episodes/${data.episode.id}`,
                label: data.episode.name,
            },
        ];
    }

    public onClickDelete(episode: QueriedEpisode): void {
        this.modalService
            .openConfirmationModal({
                title: "Delete episode",
                message: `Are you sure you want to delete this episode? (${episode.name})`,
            })
            .then(() => this.performDelete(episode.id, episode.source.id))
            .catch(() => {
                // Do nothing on cancel / dismissal.
            });
    }

    private performDelete(episodeId: string, sourceId: string): void {
        this.deletingInProgress = true;
        this.deleteEpisode
            .mutate({
                variables: {
                    id: episodeId,
                },
                update: (cache) => this.updateCache(cache, episodeId),
            })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((result) => this.onMutationResult(result, sourceId));
    }

    private onMutationResult(
        result: Apollo.MutateResult<DataEntryDeleteEpisodeMutation>,
        sourceId: string
    ): void {
        this.deletingInProgress = false;
        const errors = result.data?.deleteEpisode?.errors;
        if (errors && errors.length > 0) {
            this.toastService.show({
                body: errors.map((error) => error.messages).join("\n"),
                type: "danger",
                header: "Deletion failed",
            });
        } else {
            this.toastService.show({
                body: "Episode deleted",
                type: "success",
                header: "Success",
            });
        }
        this.router.navigate([`/data-entry/sources/${sourceId}`]);
    }

    private updateCache(cache: ApolloCache, episodeId: string): void {
        const identified = cache.identify({
            __typename: "EpisodeType",
            id: episodeId,
        });
        cache.evict({ id: identified });
        cache.gc();
    }
}
