import { describe, expect, it } from 'vitest';
import { instantiate } from '@/src/utils/instantiate';
import { InternalList } from '@/src/resources/internal-list/models/InternalList';
import { ListConfig } from '@/src/resources/list-config/models/ListConfig';
import { Paginated } from '@/src/shared/models/Paginated';

const message = { 'pt-br': 'ok', 'es-mx': 'ok', 'en-us': 'ok' };

describe('instantiate', () => {
  it('instantiates each item when the root is an array, filling missing arrays', () => {
    const response = instantiate(InternalList)({ success: true, message, data: [{ id: 1, key: 'status', name: 'Status', display_style: 'badge' }] });

    expect(response.data[0].items).toEqual([]);
    expect(response.message).toBe(message);
  });

  it('stabilizes nested arrays from the root class', () => {
    const response = instantiate(ListConfig)({ success: true, message, data: { internal_lists: [{ id: 1, key: 'k', name: 'N', display_style: 'text' }] } });

    expect(response.data.fields).toEqual([]);
    expect(response.data.objects).toEqual([]);
    expect(response.data.internal_lists[0].items).toEqual([]);
  });

  it('supports generic roots', () => {
    const response = instantiate(Paginated<number>)({ success: true, message, data: { meta: { page: 1, per_page: 15, total: 0, last_page: 1 } } });

    expect(response.data).toBeInstanceOf(Paginated);
    expect(response.data.items).toEqual([]);
  });

  it('keeps null data untouched', () => {
    expect(instantiate(InternalList)({ success: false, message, data: null }).data).toBeNull();
  });
});
