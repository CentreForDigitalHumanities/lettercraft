import { DestroyRef, Injectable } from '@angular/core';
import { CreateLetterMutation, DataEntryCreateLetterGQL, DataEntryCreateLetterMutation } from 'generated/graphql';
import { Apollo } from 'apollo-angular';
import { CreateEntityDescriptionAbstract } from './create-entity-abstract';


@Injectable()
export class CreateLetterService extends CreateEntityDescriptionAbstract<DataEntryCreateLetterMutation, CreateLetterMutation> {
    relatedName = 'letters';

    constructor(
        createMutation: DataEntryCreateLetterGQL,
        destroyRef: DestroyRef
    ) {
        super(createMutation, destroyRef);
    }


    protected resultData(
        result: Apollo.MutateResult<DataEntryCreateLetterMutation>
    ): CreateLetterMutation | undefined {
        return result.data?.createLetter || undefined;
    }

}
