import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from "@angular/core";

@Component({
    selector: "lc-base-modal",
    templateUrl: "./base-modal.component.html",
    styleUrls: ["./base-modal.component.scss"],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class BaseModalComponent {
    @Input() title = "Lettercraft";
    @Input() showFooter: boolean = true;
    @Output() dismiss = new EventEmitter<void>();

    dismissModal(): void {
        this.dismiss.emit();
    }
}
