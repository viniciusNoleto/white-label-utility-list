import { desc, count } from 'drizzle-orm';
import { db } from '@/libs/db';
import { listRecords } from '@/db/schema';
import { requireApiUser } from '@/libs/auth/dal';
import { jsonOk, jsonError, msg, MESSAGES } from '@/libs/api';
import { parseListRecordsFilters, buildListRecordsFilterCondition } from '@/libs/list-records-filter';
import { validateListRecordValues } from '@/libs/list-records-validation';

/** Mesmo maior valor que a UI oferece (10/15/25/50/100). Sem teto, `?per_page=1000000` virava um dump da tabela. */
const MAX_PER_PAGE = 100;

export async function GET(request: Request) {
  const { response } = await requireApiUser(request);
  if (response) return response;

  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Math.floor(Number(searchParams.get('page'))) || 1);
    const perPage = Math.min(MAX_PER_PAGE, Math.max(1, Math.floor(Number(searchParams.get('per_page'))) || 15));

    const filters = parseListRecordsFilters(searchParams);
    const searchCondition = await buildListRecordsFilterCondition(filters);

    const [{ value: total }] = await db
      .select({ value: count() })
      .from(listRecords)
      .where(searchCondition);

    const items = await db
      .select()
      .from(listRecords)
      .where(searchCondition)
      .orderBy(desc(listRecords.created_at), desc(listRecords.id))
      .limit(perPage)
      .offset((page - 1) * perPage);

    return jsonOk(
      {
        items,
        meta: {
          page,
          per_page: perPage,
          total,
          last_page: Math.max(1, Math.ceil(total / perPage)),
        },
      },
      MESSAGES.operationOk,
    );
  } catch (error) {
    console.error('[list-records:get]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}

export async function POST(request: Request) {
  const { user, response } = await requireApiUser(request);
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);

    const validation = await validateListRecordValues(body?.values);
    if (!validation.ok) return jsonError(validation.message, 422);

    const [created] = await db.insert(listRecords).values({
      values: validation.values,
      created_by: user!.id,
    }).returning();

    return jsonOk(created, msg('Registro criado com sucesso.', 'Registro creado con éxito.', 'Record created successfully.'), 201);
  } catch (error) {
    console.error('[list-records:post]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
