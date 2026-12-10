import { NgModule } from '@angular/core';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { SharedModule } from './shared.module';
import { ApolloTestingModule } from 'apollo-angular/testing';
import { DataEntrySharedModule } from '../data-entry/shared/data-entry-shared.module';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { loadDevMessages, loadErrorMessages } from '@apollo/client/dev';
import { environment } from '@env';
import { provideRouter } from '@angular/router';

if (!environment.production) {
    loadDevMessages();
    loadErrorMessages();
}


@NgModule({
    exports: [
        SharedModule,
        ApolloTestingModule,
        DataEntrySharedModule,
    ],
    imports: [
        SharedModule,
        DataEntrySharedModule
    ],
    providers: [
        provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting(),
        provideRouter([])
    ]
})
export class SharedTestingModule { }
