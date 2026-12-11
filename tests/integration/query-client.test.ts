import { describe, expect, it } from 'vitest';
import { toQueryResponse } from '@/libs/queryClient';
import { ListConfig } from '@/src/resources/list-config/models/ListConfig';

describe('toQueryResponse', () => {
  it('serializes dates like the API route', () => {
    const response = toQueryResponse({ created_at: new Date('2026-01-02T03:04:05.000Z') });

    expect(response.success).toBe(true);
    expect(response.data.created_at).toBe('2026-01-02T03:04:05.000Z');
  });

  it('instantiates the root class and returns plain objects for hydration', () => {
    const response = toQueryResponse({ internal_lists: [{ id: 1, key: 'k', name: 'N', display_style: 'text' as const }] }, ListConfig);

    expect(response.data.fields).toEqual([]);
    expect(response.data.internal_lists[0].items).toEqual([]);
    expect(Object.getPrototypeOf(response.data)).toBe(Object.prototype);
    expect(Object.getPrototypeOf(response.data.internal_lists[0])).toBe(Object.prototype);
  });
});
