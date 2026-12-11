import { describe, expect, it } from 'vitest';
import { asc, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { internalListItems, internalLists, listColumns, listFields, listRecords, objectFields, objects, users } from '@/db/schema';
import { DELETE as deleteField, PUT as updateField } from '@/app/api/settings/fields/[id]/route';
import { POST as createField } from '@/app/api/settings/fields/route';
import { PATCH as reorderFields } from '@/app/api/settings/fields/reorder/route';
import { POST as createColumn } from '@/app/api/settings/columns/route';
import { DELETE as deleteList } from '@/app/api/settings/lists/[id]/route';
import { PUT as updateItem } from '@/app/api/settings/lists/[id]/items/[itemId]/route';
import { POST as createObject } from '@/app/api/settings/objects/route';
import { PUT as syncObjectFields } from '@/app/api/settings/objects/[id]/fields/route';
import { PATCH as rejectUser } from '@/app/api/admin/users/[id]/reject/route';
import { PATCH as approveUser } from '@/app/api/admin/users/[id]/approve/route';
import { GET as listUsers } from '@/app/api/admin/users/route';
import { DELETE as deleteUser } from '@/app/api/admin/users/[id]/route';
import { apiRequest, createAuthenticated, createUser, routeParams } from './helpers';

const asAdmin = () => createAuthenticated({ role: 'admin' });

describe('settings integrity', () => {
  it('deleting a field also deletes the columns that pointed to it', async () => {
    const { cookie } = await asAdmin();
    const [field] = await db.insert(listFields).values({ key: 'titulo', label: 'Título', type: 'text' }).returning();
    await db.insert(listColumns).values({ field_key: 'titulo', label: 'Título' });

    const response = await deleteField(apiRequest(`/api/settings/fields/${field.id}`, { method: 'DELETE', cookie }), routeParams({ id: String(field.id) }));

    expect(response.status).toBe(200);
    expect(await db.select().from(listColumns)).toHaveLength(0);
  });

  it('refuses to create a column for a field or sub-field that does not exist', async () => {
    const { cookie } = await asAdmin();

    const response = await createColumn(apiRequest('/api/settings/columns', { method: 'POST', cookie, body: { field_key: 'ghost', label: 'Fantasma' } }));

    expect(response.status).toBe(422);
  });

  it('creates composite columns only when every referenced field exists', async () => {
    const { cookie } = await asAdmin();
    const [person] = await db.insert(objects).values({ key: 'pessoa', name: 'Pessoa' }).returning();
    await db.insert(objectFields).values({ object_id: person.id, key: 'cidade', label: 'Cidade', type: 'text' });
    await db.insert(listFields).values([
      { key: 'titulo', label: 'Título', type: 'text' },
      { key: 'paciente', label: 'Paciente', type: 'object', object_id: person.id },
    ]);

    const create = (template: string) => createColumn(apiRequest('/api/settings/columns', { method: 'POST', cookie, body: { template, label: 'Endereço' } }));

    expect((await create('{titulo}: {paciente.cidade}')).status).toBe(201);
    expect((await create('{titulo}: {paciente.ghost}')).status).toBe(422);
    expect((await create('sem campos')).status).toBe(422);

    const [column] = await db.select().from(listColumns);
    expect(column).toMatchObject({ field_key: null, sub_path: null, template: '{titulo}: {paciente.cidade}' });
  });

  it('deleting a field referenced by a composite column deletes the column', async () => {
    const { cookie } = await asAdmin();
    const [field] = await db.insert(listFields).values({ key: 'titulo', label: 'Título', type: 'text' }).returning();
    await db.insert(listFields).values({ key: 'outro', label: 'Outro', type: 'text' });
    await db.insert(listColumns).values([
      { template: '{titulo} {outro}', label: 'Ambos' },
      { template: '{outro}', label: 'Outro' },
    ]);

    await deleteField(apiRequest(`/api/settings/fields/${field.id}`, { method: 'DELETE', cookie }), routeParams({ id: String(field.id) }));

    expect((await db.select().from(listColumns)).map(column => column.label)).toEqual(['Outro']);
  });

  it('reorder is all-or-nothing: one unknown id leaves every position untouched', async () => {
    const { cookie } = await asAdmin();
    const fields = await db.insert(listFields).values([
      { key: 'a', label: 'A', type: 'text', position: 0 },
      { key: 'b', label: 'B', type: 'text', position: 1 },
    ]).returning();

    const response = await reorderFields(apiRequest('/api/settings/fields/reorder', {
      method: 'PATCH',
      cookie,
      body: { changes: [{ id: fields[0].id, position: 1 }, { id: 99999, position: 0 }] },
    }));

    expect(response.status).toBe(404);
    const rows = await db.select().from(listFields).orderBy(asc(listFields.id));
    expect(rows.map(row => row.position)).toEqual([0, 1]);
  });

  it('refuses (409, not 500) to delete a list that is used by an object part', async () => {
    const { cookie } = await asAdmin();
    const [list] = await db.insert(internalLists).values({ key: 'setores', name: 'Setores' }).returning();
    const [object] = await db.insert(objects).values({ key: 'pessoa', name: 'Pessoa' }).returning();
    await db.insert(objectFields).values({ object_id: object.id, key: 'setor', label: 'Setor', type: 'select', internal_list_id: list.id });

    const response = await deleteList(apiRequest(`/api/settings/lists/${list.id}`, { method: 'DELETE', cookie }), routeParams({ id: String(list.id) }));

    expect(response.status).toBe(409);
  });

  it('renaming a list item updates the records that used the old label (top-level and inside objects)', async () => {
    const { cookie } = await asAdmin();
    const [list] = await db.insert(internalLists).values({ key: 'status', name: 'Status' }).returning();
    const [item] = await db.insert(internalListItems).values({ list_id: list.id, label: 'Ativo' }).returning();
    const [object] = await db.insert(objects).values({ key: 'pessoa', name: 'Pessoa' }).returning();
    await db.insert(objectFields).values({ object_id: object.id, key: 'situacao', label: 'Situação', type: 'select', internal_list_id: list.id });
    await db.insert(listFields).values([
      { key: 'status', label: 'Status', type: 'select', internal_list_id: list.id },
      { key: 'responsavel', label: 'Responsável', type: 'object', object_id: object.id },
    ]);
    await db.insert(listRecords).values([
      { values: { status: 'Ativo', responsavel: { situacao: 'Ativo' } } },
      { values: { status: 'Inativo', responsavel: null } },
    ]);

    const response = await updateItem(
      apiRequest(`/api/settings/lists/${list.id}/items/${item.id}`, { method: 'PUT', cookie, body: { label: 'Em atividade' } }),
      routeParams({ id: String(list.id), itemId: String(item.id) }),
    );

    expect(response.status).toBe(200);
    const records = await db.select().from(listRecords).orderBy(asc(listRecords.id));
    expect(records[0].values).toEqual({ status: 'Em atividade', responsavel: { situacao: 'Em atividade' } });
    expect(records[1].values).toEqual({ status: 'Inativo', responsavel: null });
  });

  it('object and parts are created in one transaction: a bad part creates nothing', async () => {
    const { cookie } = await asAdmin();

    const response = await createObject(apiRequest('/api/settings/objects', {
      method: 'POST',
      cookie,
      body: { key: 'pessoa', name: 'Pessoa', fields: [{ key: 'setor', label: 'Setor', type: 'select', required: false, internal_list_id: 999 }] },
    }));

    expect(response.status).toBe(422);
    expect(await db.select().from(objects)).toHaveLength(0);
  });

  it('syncing parts can remove a part and re-add one with the same key (delete runs before insert)', async () => {
    const { cookie } = await asAdmin();
    const [object] = await db.insert(objects).values({ key: 'pessoa', name: 'Pessoa' }).returning();
    await db.insert(objectFields).values({ object_id: object.id, key: 'nome', label: 'Nome', type: 'text' });

    const response = await syncObjectFields(
      apiRequest(`/api/settings/objects/${object.id}/fields`, {
        method: 'PUT',
        cookie,
        body: { fields: [{ id: null, key: 'nome', label: 'Nome completo', type: 'text', required: true, internal_list_id: null }] },
      }),
      routeParams({ id: String(object.id) }),
    );

    expect(response.status).toBe(200);
    const parts = await db.select().from(objectFields).where(eq(objectFields.object_id, object.id));
    expect(parts).toEqual([expect.objectContaining({ key: 'nome', label: 'Nome completo', required: true })]);
  });
});

describe('field masks', () => {
  it('keeps the mask only on short text fields and refuses masks without editable characters', async () => {
    const { cookie } = await asAdmin();
    const create = (body: object) => createField(apiRequest('/api/settings/fields', { method: 'POST', cookie, body }));

    const created = await create({ key: 'cpf', label: 'CPF', type: 'text', mask: ' 999.999.999-99 ' });
    expect(created.status).toBe(201);
    expect((await created.json()).data.mask).toBe('999.999.999-99');

    const numberField = await create({ key: 'qtd', label: 'Qtd', type: 'number', mask: '999' });
    expect((await numberField.json()).data.mask).toBeNull();

    expect((await create({ key: 'ruim', label: 'Ruim', type: 'text', mask: '---' })).status).toBe(422);
  });

  it('changing the type of a field away from text clears its mask', async () => {
    const { cookie } = await asAdmin();
    const [field] = await db.insert(listFields).values({ key: 'cpf', label: 'CPF', type: 'text', mask: '999.999.999-99' }).returning();

    const response = await updateField(
      apiRequest(`/api/settings/fields/${field.id}`, { method: 'PUT', cookie, body: { type: 'long_text' } }),
      routeParams({ id: String(field.id) }),
    );

    expect(response.status).toBe(200);
    expect((await response.json()).data.mask).toBeNull();
  });

  it('object parts keep the mask only on short text parts', async () => {
    const { cookie } = await asAdmin();

    const response = await createObject(apiRequest('/api/settings/objects', {
      method: 'POST',
      cookie,
      body: {
        key: 'pessoa',
        name: 'Pessoa',
        fields: [
          { key: 'cpf', label: 'CPF', type: 'text', mask: '999.999.999-99' },
          { key: 'obs', label: 'Obs', type: 'long_text', mask: '999' },
        ],
      },
    }));

    expect(response.status).toBe(201);
    const parts = await db.select().from(objectFields).orderBy(asc(objectFields.position));
    expect(parts.map(part => part.mask)).toEqual(['999.999.999-99', null]);
  });
});

describe('field default values', () => {
  const create = (cookie: string, body: object) => createField(apiRequest('/api/settings/fields', { method: 'POST', cookie, body }));

  it('validates the default against the field type and mask, and never keeps one on object fields', async () => {
    const { cookie } = await asAdmin();
    const [object] = await db.insert(objects).values({ key: 'pessoa', name: 'Pessoa' }).returning();

    const relative = await create(cookie, { key: 'prazo', label: 'Prazo', type: 'date', default_value: { mode: 'relative', amount: 1, unit: 'month' } });
    expect((await relative.json()).data.default_value).toEqual({ mode: 'relative', amount: 1, unit: 'month' });

    const absolute = await create(cookie, { key: 'inicio', label: 'Início', type: 'date', default_value: { mode: 'absolute', date: '2026-02-01' } });
    expect((await absolute.json()).data.default_value).toEqual({ mode: 'absolute', date: '2026-02-01' });

    const cpf = await create(cookie, { key: 'cpf', label: 'CPF', type: 'text', mask: '999.999.999-99', default_value: '12345678901' });
    expect((await cpf.json()).data.default_value).toBe('12345678901');

    const objectField = await create(cookie, { key: 'pessoa', label: 'Pessoa', type: 'object', object_id: object.id, default_value: 'x' });
    expect((await objectField.json()).data.default_value).toBeNull();

    expect((await create(cookie, { key: 'd1', label: 'D', type: 'date', default_value: { mode: 'absolute', date: '2026-02-30' } })).status).toBe(422);
    expect((await create(cookie, { key: 'd2', label: 'D', type: 'date', default_value: { mode: 'relative', amount: -1, unit: 'day' } })).status).toBe(422);
    expect((await create(cookie, { key: 'd3', label: 'D', type: 'date', default_value: { mode: 'relative', amount: 1, unit: 'year' } })).status).toBe(422);
    expect((await create(cookie, { key: 'n1', label: 'N', type: 'number', default_value: '10' })).status).toBe(422);
    expect((await create(cookie, { key: 'c2', label: 'C', type: 'text', mask: '999', default_value: '12' })).status).toBe(422);
  });

  it('refuses a select default that is not an item of the list (exact label)', async () => {
    const { cookie } = await asAdmin();
    const [list] = await db.insert(internalLists).values({ key: 'status', name: 'Status' }).returning();
    await db.insert(internalListItems).values({ list_id: list.id, label: 'Aberto' });

    expect((await create(cookie, { key: 's1', label: 'S', type: 'select', internal_list_id: list.id, default_value: 'aberto' })).status).toBe(422);
    expect((await create(cookie, { key: 's2', label: 'S', type: 'select', internal_list_id: list.id, default_value: 'Aberto' })).status).toBe(201);
  });

  it('drops the default when the type changes without a new one, and requires the type to send a default', async () => {
    const { cookie } = await asAdmin();
    const [field] = await db.insert(listFields).values({ key: 'qtd', label: 'Qtd', type: 'number', default_value: 5 }).returning();
    const update = (body: object) => updateField(apiRequest(`/api/settings/fields/${field.id}`, { method: 'PUT', cookie, body }), routeParams({ id: String(field.id) }));

    expect((await update({ default_value: 3 })).status).toBe(422);
    expect((await (await update({ label: 'Quantidade' })).json()).data.default_value).toBe(5);
    expect((await (await update({ type: 'text' })).json()).data.default_value).toBeNull();
  });

  it('renaming a list item also renames the select defaults that used it', async () => {
    const { cookie } = await asAdmin();
    const [list] = await db.insert(internalLists).values({ key: 'status', name: 'Status' }).returning();
    const [item] = await db.insert(internalListItems).values({ list_id: list.id, label: 'Ativo' }).returning();
    await db.insert(listFields).values({ key: 'status', label: 'Status', type: 'select', internal_list_id: list.id, default_value: 'Ativo' });

    await updateItem(
      apiRequest(`/api/settings/lists/${list.id}/items/${item.id}`, { method: 'PUT', cookie, body: { label: 'Em atividade' } }),
      routeParams({ id: String(list.id), itemId: String(item.id) }),
    );

    const [field] = await db.select().from(listFields);
    expect(field.default_value).toBe('Em atividade');
  });
});

describe('admin user management', () => {
  it('an admin cannot delete their own account', async () => {
    const { cookie, user } = await asAdmin();

    const deleted = await deleteUser(apiRequest(`/api/admin/users/${user.id}`, { method: 'DELETE', cookie }), routeParams({ id: String(user.id) }));

    expect(deleted.status).toBe(409);
  });

  it('rejecting a pending request deletes it (there is no "rejected" status)', async () => {
    const { cookie } = await asAdmin();
    const pending = await createUser({ status: 'pending' });

    const response = await rejectUser(apiRequest(`/api/admin/users/${pending.id}/reject`, { method: 'PATCH', cookie, body: {} }), routeParams({ id: String(pending.id) }));

    expect(response.status).toBe(200);
    expect(await db.select().from(users).where(eq(users.id, pending.id))).toHaveLength(0);
  });

  it('reject only applies to pending requests: an approved account is untouched (404)', async () => {
    const { cookie, user } = await asAdmin();

    const response = await rejectUser(apiRequest(`/api/admin/users/${user.id}/reject`, { method: 'PATCH', cookie, body: {} }), routeParams({ id: String(user.id) }));

    expect(response.status).toBe(404);
    expect(await db.select().from(users).where(eq(users.id, user.id))).toHaveLength(1);
  });

  it('approve moves a pending request to the users list; approving twice is 404', async () => {
    const { cookie } = await asAdmin();
    const pending = await createUser({ status: 'pending', name: 'Bia' });

    const first = await approveUser(apiRequest(`/api/admin/users/${pending.id}/approve`, { method: 'PATCH', cookie, body: {} }), routeParams({ id: String(pending.id) }));
    const second = await approveUser(apiRequest(`/api/admin/users/${pending.id}/approve`, { method: 'PATCH', cookie, body: {} }), routeParams({ id: String(pending.id) }));

    expect(first.status).toBe(200);
    expect(second.status).toBe(404);

    const approved = await (await listUsers(apiRequest('/api/admin/users?status=approved', { cookie }))).json();
    const stillPending = await (await listUsers(apiRequest('/api/admin/users?status=pending', { cookie }))).json();

    expect(approved.data.map((user: { name: string }) => user.name)).toContain('Bia');
    expect(approved.data[0]).toHaveProperty('role');
    expect(approved.data[0]).not.toHaveProperty('password_hash');
    expect(stillPending.data).toEqual([]);
  });

  it('deleting a user erases the account but keeps the records they created (author set to null)', async () => {
    const { cookie } = await asAdmin();
    const target = await createUser();
    const [record] = await db.insert(listRecords).values({ values: { titulo: 'A' }, created_by: target.id }).returning();

    const response = await deleteUser(apiRequest(`/api/admin/users/${target.id}`, { method: 'DELETE', cookie }), routeParams({ id: String(target.id) }));

    expect(response.status).toBe(200);
    expect(await db.select().from(users).where(eq(users.id, target.id))).toHaveLength(0);
    const [kept] = await db.select().from(listRecords).where(eq(listRecords.id, record.id));
    expect(kept.created_by).toBeNull();
  });

  it('non-admins get 403 on admin routes', async () => {
    const { cookie } = await createAuthenticated({ role: 'user' });
    const target = await createUser();

    const response = await deleteUser(apiRequest(`/api/admin/users/${target.id}`, { method: 'DELETE', cookie }), routeParams({ id: String(target.id) }));

    expect(response.status).toBe(403);
  });
});
