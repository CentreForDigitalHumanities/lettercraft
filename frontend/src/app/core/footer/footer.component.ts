import { Component, ChangeDetectionStrategy } from '@angular/core';
import { environment } from '@env';

@Component({
    selector: 'lc-footer',
    templateUrl: './footer.component.html',
    styleUrls: ['./footer.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class FooterComponent {
    environment = environment;
}
