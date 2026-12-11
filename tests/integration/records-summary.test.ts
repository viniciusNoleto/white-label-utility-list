import { describe, expect, it } from 'vitest';
import { db } from '@/db/client';
import { internalListItems, internalLists, listFields, listRecords, objectFields, objects } from '@/db/schema';
import { GET as summaryGet } from '@/app/api/list-records/summary/route';
import { apiRequest, createAuthenticated } from './helpers';

async function seed() {
  const [status] = await db.insert(internalLists).values({ key: 'status', name: 'Status' }).returning();
  const [cities] = await db.insert(internalLists).values({ key: 'cidades', name: 'Cidades' }).returning();
  await db.insert(internalListItems).values([
    { list_id: status.id, label: 'Aberto', position: 0 },
    { list_id: status.id, label: 'Fechado', position: 1 },
    { list_id: cities.id, label: 'Norte', position: 0 },
    { list_id: cities.id, label: 'Sul', position: 1 },
  ]);

  const [person] = await db.insert(objects).values({ key: 'pessoa', name: 'Pessoa' }).returning();
  await db.insert(objectFields).values([
    { object_id: person.id, key: 'nome', label: 'Nome', type: 'text', position: 0 },
    { object_id: person.id, key: 'cidade', label: 'Cidade', type: 'select', internal_list_id: cities.id, position: 1 },
  ]);

  await db.insert(listFields).values([
    { key: 'titulo', label: 'Título', type: 'text', position: 0 },
    { key: 'status', label: 'Status', type: 'select', internal_list_id: status.id, position: 1 },
    { key: 'pessoa', label: 'Pessoa', type: 'object', object_id: person.id, position: 2 },
  ]);

  await db.insert(listRecords).values([
    { values: { titulo: 'A', status: 'Aberto', pessoa: { nome: 'x', cidade: 'Norte' } } },
    { values: { titulo: 'B', status: 'Aberto', pessoa: { nome: 'y', cidade: 'Norte' } } },
    { values: { titulo: 'C', status: 'Fechado', pessoa: { nome: 'z', cidade: 'Sul' } } },
    { values: { titulo: 'D', status: '', pessoa: null } },
  ]);
}

async function get(cookie: string, params: Record<string, unknown>) {
  const search = new URLSearchParams(Object.entries(params).map(([key, value]) => [key, JSON.stringify(value)]));
  const response = await summaryGet(apiRequest(`/api/list-records/summary?${search}`, { cookie }));

  return { status: response.status, body: await response.json() };
}

describe('GET /api/list-records/summary', () => {
  it('counts records per combination of select fields, including object sub-fields and empty values', async () => {
    const { cookie } = await createAuthenticated({ role: 'admin' });
    await seed();

    const { status, body } = await get(cookie, { group_by: ['status', 'pessoa.cidade'] });

    expect(status).toBe(200);
    expect(body.data.total).toBe(4);
    expect(body.data.groups).toEqual([
      { values: ['Aberto', 'Norte'], count: 2 },
      { values: ['', ''], count: 1 },
      { values: ['Fechado', 'Sul'], count: 1 },
    ]);
  });

  it('applies value filters and returns only the total without group_by', async () => {
    const { cookie } = await createAuthenticated({ role: 'admin' });
    await seed();

    const { body } = await get(cookie, { filters: [{ path: 'pessoa.cidade', values: ['Norte', 'Sul'] }] });

    expect(body.data).toEqual({ total: 3, groups: [] });
  });

  it('rejects grouping by a field that is not a select (422)', async () => {
    const { cookie } = await createAuthenticated({ role: 'admin' });
    await seed();

    expect((await get(cookie, { group_by: ['titulo'] })).status).toBe(422);
    expect((await get(cookie, { group_by: ['pessoa.nome'] })).status).toBe(422);
    expect((await get(cookie, { group_by: ['status', 'status'] })).status).toBe(422);
  });

  it('groups and filters date fields by month or year, but never by the exact day', async () => {
    const { cookie } = await createAuthenticated({ role: 'admin' });
    await db.insert(listFields).values({ key: 'prazo', label: 'Prazo', type: 'date', position: 0 });
    await db.insert(listRecords).values([
      { values: { prazo: '2026-01-10' } },
      { values: { prazo: '2026-01-25' } },
      { values: { prazo: '2026-03-02' } },
      { values: { prazo: '2025-12-31' } },
      { values: { prazo: '' } },
    ]);

    expect((await get(cookie, { group_by: ['prazo:month'] })).body.data.groups).toEqual([
      { values: ['2026-01'], count: 2 },
      { values: [''], count: 1 },
      { values: ['2025-12'], count: 1 },
      { values: ['2026-03'], count: 1 },
    ]);

    const byYear = await get(cookie, { group_by: ['prazo:year'], filters: [{ path: 'prazo:month', values: ['2026-01', '2025-12'] }] });
    expect(byYear.body.data.groups).toEqual([
      { values: ['2026'], count: 2 },
      { values: ['2025'], count: 1 },
    ]);

    expect((await get(cookie, { group_by: ['prazo'] })).status).toBe(422);
    expect((await get(cookie, { group_by: ['prazo:day'] })).status).toBe(422);
  });

  it('rejects a month or year granularity on a non-date field (422)', async () => {
    const { cookie } = await createAuthenticated({ role: 'admin' });
    await seed();

    expect((await get(cookie, { group_by: ['status:month'] })).status).toBe(422);
  });

  it('is admin only (403)', async () => {
    const { cookie } = await createAuthenticated();

    expect((await get(cookie, { group_by: ['status'] })).status).toBe(403);
  });
});
