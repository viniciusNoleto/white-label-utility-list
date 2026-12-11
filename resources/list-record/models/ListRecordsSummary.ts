export interface IListRecordsSummaryGroup {
  values?: string[];
  count: number;
}

export interface IListRecordsSummary {
  total: number;
  groups?: IListRecordsSummaryGroup[];
}

export class ListRecordsSummaryGroup {
  values: string[];
  count: number;

  constructor(data: IListRecordsSummaryGroup) {
    this.values = data.values ?? [];
    this.count = data.count;
  }
}

export class ListRecordsSummary {
  total: number;
  groups: ListRecordsSummaryGroup[];

  constructor(data: IListRecordsSummary) {
    this.total = data.total;
    this.groups = (data.groups ?? []).map(group => new ListRecordsSummaryGroup(group));
  }
}
