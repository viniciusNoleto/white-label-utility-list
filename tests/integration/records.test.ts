import { describe, expect, it } from 'vitest';
import { db } from '@/db/client';
import { internalListItems, internalLists, listColumns, listFields, listRecords, objectFields, objects } from '@/db/schema';
import { GET as listRecordsGet, POST as listRecordsPost } from '@/app/api/list-records/route';
import { PUT as listRecordPut } from '@/app/api/list-records/[id]/route';
import { GET as exportEstimate } from '@/app/api/list-records/export-estimate/route';
import { apiRequest, createAuthenticated, routeParams } from './helpers';

async function seedConfig() {
  const [status] = await db.insert(internalLists).values({ key: 'status', name: 'Status' }).returning();
  await db.insert(internalListItems).values([
    { list_id: status.id, label: 'Ativo', position: 0 },
    { list_id: status.id, label: 'Inativo', position: 1 },
  ]);

  const [person] = await db.insert(objects).values({ key: 'pessoa', name: 'Pessoa' }).returning();
  await db.insert(objectFields).values([
    { object_id: person.id, key: 'nome', label: 'Nome', type: 'text', required: true, position: 0 },
    { object_id: person.id, key: 'idade', label: 'Idade', type: 'number', required: false, position: 1 },
  ]);

  await db.insert(listFields).values([
    { key: 'titulo', label: 'Título', type: 'text', required: true, position: 0 },
    { key: 'status', label: 'Status', type: 'select', internal_list_id: status.id, position: 1 },
    { key: 'valor', label: 'Valor', type: 'number', position: 2 },
    { key: 'data', label: 'Data', type: 'date', position: 3 },
    { key: 'responsavel', label: 'Responsável', type: 'object', object_id: person.id, position: 4 },
  ]);

  const columns = await db.insert(listColumns).values([
    { field_key: 'titulo', label: 'Título', position: 0 },
    { field_key: 'status', label: 'Status', position: 1 },
  ]).returning();

  return { titleColumn: columns[0], statusColumn: columns[1] };
}

async function post(cookie: string, values: unknown) {
  const response = await listRecordsPost(apiRequest('/api/list-records', { method: 'POST', cookie, body: { values } }));
  return { status: response.status, body: await response.json() };
}

describe('record validation on the server', () => {
  it('accepts valid values and normalizes them (numeric strings → numbers, empty optionals)', async () => {
    const { cookie } = await createAuthenticated();
    await seedConfig();

    const { status, body } = await post(cookie, { titulo: 'A', status: 'Ativo', valor: '10.5', data: '2026-02-28', extra: 'descartado' });

    expect(status).toBe(201);
    expect(body.data.values).toEqual({ titulo: 'A', status: 'Ativo', valor: 10.5, data: '2026-02-28', responsavel: null });
  });

  it('stores empty optionals the way the front-end form expects them (number → null, others → "")', async () => {
    const { cookie } = await createAuthenticated();
    await seedConfig();

    const { body } = await post(cookie, { titulo: 'A', valor: '', data: '' });

    expect(body.data.values).toEqual({ titulo: 'A', status: '', valor: null, data: '', responsavel: null });
  });

  it.each([
    ['missing required', { status: 'Ativo' }],
    ['text in a number field', { titulo: 'A', valor: 'abc' }],
    ['impossible date', { titulo: 'A', data: '2026-02-30' }],
    ['option that is not in the list', { titulo: 'A', status: 'Talvez' }],
    ['partially filled object without its required sub-field', { titulo: 'A', responsavel: { idade: 30 } }],
    ['array instead of an object', ['x']],
    ['text over the size limit', { titulo: 'x'.repeat(1001) }],
  ])('rejects %s with 422', async (_label, values) => {
    const { cookie } = await createAuthenticated();
    await seedConfig();

    expect((await post(cookie, values)).status).toBe(422);
  });

  it('on update, keeps the data of fields that were deleted (deleting a field promises not to erase data)', async () => {
    const { cookie } = await createAuthenticated();
    await seedConfig();

    const [record] = await db.insert(listRecords).values({ values: { titulo: 'A', campo_excluido: 'histórico' } }).returning();

    const response = await listRecordPut(
      apiRequest(`/api/list-records/${record.id}`, { method: 'PUT', cookie, body: { values: { titulo: 'B' } } }),
      routeParams({ id: String(record.id) }),
    );

    expect(response.status).toBe(200);
    expect((await response.json()).data.values).toMatchObject({ titulo: 'B', campo_excluido: 'histórico' });
  });
});

describe('masked text fields', () => {
  it('stores only the raw value and rejects incomplete or already formatted values', async () => {
    const { cookie } = await createAuthenticated();
    await db.insert(listFields).values({ key: 'cpf', label: 'CPF', type: 'text', mask: '999.999.999-99' });

    const created = await post(cookie, { cpf: '12345678901' });

    expect(created.status).toBe(201);
    expect(created.body.data.values).toEqual({ cpf: '12345678901' });
    expect((await post(cookie, { cpf: '1234' })).status).toBe(422);
    expect((await post(cookie, { cpf: '123.456.789-01' })).status).toBe(422);
    expect((await post(cookie, { cpf: '' })).status).toBe(201);
  });

  it('on update, keeps a value saved before the mask existed as long as it is unchanged', async () => {
    const { cookie } = await createAuthenticated();
    await db.insert(listFields).values({ key: 'cpf', label: 'CPF', type: 'text', mask: '999.999.999-99' });

    const [record] = await db.insert(listRecords).values({ values: { cpf: 'legado' } }).returning();
    const update = (cpf: string) => listRecordPut(
      apiRequest(`/api/list-records/${record.id}`, { method: 'PUT', cookie, body: { values: { cpf } } }),
      routeParams({ id: String(record.id) }),
    );

    expect((await update('legado')).status).toBe(200);
    expect((await update('outro')).status).toBe(422);
  });
});

describe('record filters', () => {
  it('select filters by exact option ("Ativo" no longer matches "Inativo")', async () => {
    const { cookie } = await createAuthenticated();
    const { statusColumn } = await seedConfig();
    await db.insert(listRecords).values([{ values: { titulo: 'A', status: 'Ativo' } }, { values: { titulo: 'B', status: 'Inativo' } }]);

    const filters = encodeURIComponent(JSON.stringify([{ column_id: statusColumn.id, value: 'ativo' }]));
    const body = await (await listRecordsGet(apiRequest(`/api/list-records?filters=${filters}`, { cookie }))).json();

    expect(body.data.items.map((item: any) => item.values.titulo)).toEqual(['A']);
  });

  it('text filters treat % and _ literally', async () => {
    const { cookie } = await createAuthenticated();
    const { titleColumn } = await seedConfig();
    await db.insert(listRecords).values([{ values: { titulo: '100% pronto' } }, { values: { titulo: '100 pronto' } }]);

    const filters = encodeURIComponent(JSON.stringify([{ column_id: titleColumn.id, value: '100%' }]));
    const body = await (await listRecordsGet(apiRequest(`/api/list-records?filters=${filters}`, { cookie }))).json();

    expect(body.data.items.map((item: any) => item.values.titulo)).toEqual(['100% pronto']);
  });

  it('composite columns filter by one part, or by any part when no part is given', async () => {
    const { cookie } = await createAuthenticated();
    await seedConfig();
    const [summary] = await db.insert(listColumns).values({ template: '{titulo} - {responsavel.nome}', label: 'Resumo' }).returning();
    await db.insert(listRecords).values([
      { values: { titulo: 'Ana', responsavel: { nome: 'Bruno' } } },
      { values: { titulo: 'Bruno', responsavel: { nome: 'Carla' } } },
    ]);

    const search = async (filter: object) => {
      const filters = encodeURIComponent(JSON.stringify([{ column_id: summary.id, ...filter }]));
      const body = await (await listRecordsGet(apiRequest(`/api/list-records?filters=${filters}`, { cookie }))).json();
      return body.data.items.map((item: any) => item.values.titulo).sort();
    };

    expect(await search({ path: 'responsavel.nome', value: 'bruno' })).toEqual(['Ana']);
    expect(await search({ path: 'titulo', value: 'bruno' })).toEqual(['Bruno']);
    expect(await search({ value: 'bruno' })).toEqual(['Ana', 'Bruno']);
  });

  it('caps per_page at 100', async () => {
    const { cookie } = await createAuthenticated();

    const body = await (await listRecordsGet(apiRequest('/api/list-records?per_page=1000000', { cookie }))).json();

    expect(body.data.meta.per_page).toBe(100);
  });

  it('export estimate reports the per-export limit', async () => {
    const { cookie } = await createAuthenticated();

    const body = await (await exportEstimate(apiRequest('/api/list-records/export-estimate', { cookie }))).json();

    expect(body.data).toMatchObject({ row_count: 0, max_rows: 50_000, exceeds_limit: false });
  });
});
