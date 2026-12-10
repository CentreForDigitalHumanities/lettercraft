import { Component, Input, ChangeDetectionStrategy } from "@angular/core";
import { FormControl } from "@angular/forms";
import { actionIcons } from "@shared/icons";
import { Observable } from "rxjs";

@Component({
    selector: "lc-search-bar",
    templateUrl: "./search-bar.component.html",
    styleUrls: ["./search-bar.component.scss"],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class SearchBarComponent {
    @Input({ required: true })
    public searchControl!: FormControl<string>;

    @Input({ required: true })
    public loading$!: Observable<boolean>;

    @Input()
    public labelText = "Search";

    @Input()
    public searchText = "Searching...";

    public actionIcons = actionIcons;

    public clearSearch(): void {
        this.searchControl.setValue("");
    }

    public onSubmit(event: Event): void {
        event.preventDefault();
    }
}
