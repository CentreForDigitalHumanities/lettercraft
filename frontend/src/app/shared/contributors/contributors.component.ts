import { Component, Input, ChangeDetectionStrategy } from "@angular/core";
import { UserType } from "generated/graphql";

@Component({
    selector: "lc-contributors",
    templateUrl: "./contributors.component.html",
    styleUrls: ["./contributors.component.scss"],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class ContributorsComponent {
    @Input({ required: true })
    public contributors: Pick<UserType, "id" | "fullName">[] = [];
}
