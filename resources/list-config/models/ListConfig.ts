import type { IListField } from '@/src/resources/list-field/models/ListField';
import type { IListColumn } from '@/src/resources/list-column/models/ListColumn';
import { InternalList, type IInternalList } from '@/src/resources/internal-list/models/InternalList';
import { ObjectModel, type IObject } from '@/src/resources/object/models/Object';

export interface IListConfig {
  fields?: IListField[];
  columns?: IListColumn[];
  internal_lists?: IInternalList[];
  objects?: IObject[];
}

export class ListConfig {
  fields: IListField[];
  columns: IListColumn[];
  internal_lists: InternalList[];
  objects: ObjectModel[];

  constructor(data: IListConfig) {
    this.fields = data.fields ?? [];
    this.columns = data.columns ?? [];
    this.internal_lists = (data.internal_lists ?? []).map(list => new InternalList(list));
    this.objects = (data.objects ?? []).map(object => new ObjectModel(object));
  }
}
