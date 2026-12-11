import type { EInternalListDisplayStyle } from '../enums/InternalListDisplayStyle';
import type { EInternalListItemColor } from '../enums/InternalListItemColor';

export interface IInternalListItem {
  id: number;
  list_id: number;
  label: string;
  position: number;
  color: `${EInternalListItemColor}` | null;
}

export interface IInternalList {
  id: number;
  key: string;
  name: string;
  display_style: `${EInternalListDisplayStyle}`;
  items?: IInternalListItem[];
}

export class InternalList {
  id: number;
  key: string;
  name: string;
  display_style: `${EInternalListDisplayStyle}`;
  items: IInternalListItem[];

  constructor(data: IInternalList) {
    this.id = data.id;
    this.key = data.key;
    this.name = data.name;
    this.display_style = data.display_style;
    this.items = data.items ?? [];
  }
}
