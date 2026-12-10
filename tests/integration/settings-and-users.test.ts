import { describe, expect, it } from 'vitest';
import { asc, eq } from 'drizzle-orm';
import { db } from '@/libs/db';
import { internalListItems, internalLists, listColumns, listFields, listRecords, objectFields, objects, users } from '@/db/schema';
import { DELETE as deleteField } from '@/app/api/settings/fields/[id]/route';
import { PATCH as reorderFields } from '@/app/api/settings/fields/reorder/route';
import { POST as createColumn } from '@/app/api/settings/columns/route';
import { DELETE as deleteList } from '@/app/api/settings/lists/[id]/route';
import { PUT as updateItem } from '@/app/api/settings/lists/[id]/items/[itemId]/route';
import { POST as createObject } from '@/app/api/settings/objects/route';
import { PUT as syncObjectFields } from '@/app/api/settings/objects/[id]/fields/route';
import { PATCH as rejectUser } from '@/app/api/admin/users/[id]/reject/route';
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

describe('admin user management', () => {
  it('an admin cannot reject or delete their own account', async () => {
    const { cookie, user } = await asAdmin();

    const rejected = await rejectUser(apiRequest(`/api/admin/users/${user.id}/reject`, { method: 'PATCH', cookie, body: {} }), routeParams({ id: String(user.id) }));
    const deleted = await deleteUser(apiRequest(`/api/admin/users/${user.id}`, { method: 'DELETE', cookie }), routeParams({ id: String(user.id) }));

    expect(rejected.status).toBe(409);
    expect(deleted.status).toBe(409);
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
