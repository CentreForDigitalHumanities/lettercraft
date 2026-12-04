import { Component, Input, ChangeDetectionStrategy } from "@angular/core";

export interface Breadcrumb {
    label: string;
    link: string;
}

@Component({
    selector: "lc-breadcrumb",
    templateUrl: "./breadcrumb.component.html",
    styleUrls: ["./breadcrumb.component.scss"],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class BreadcrumbComponent {
    @Input() breadcrumbs: Breadcrumb[] = [];
}
