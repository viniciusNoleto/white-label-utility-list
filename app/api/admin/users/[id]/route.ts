import { eq } from 'drizzle-orm';
import { db } from '@/libs/db';
import { users } from '@/db/schema';
import { requireApiAdmin } from '@/libs/auth/dal';
import { checkAdminCanRemoveAccess } from '@/libs/admin-users';
import { jsonOk, jsonError, msg, MESSAGES, parseRouteId, ApiRouteError } from '@/libs/api';


/**
 * Exclui definitivamente a conta (atende pedido de eliminação de dados pessoais — LGPD, art. 18).
 *
 * - Tokens de acesso/refresh saem por ON DELETE CASCADE (a sessão morre na hora).
 * - Registros criados pelo usuário NÃO são apagados: `list_records.created_by` vira
 *   NULL (ON DELETE SET NULL). O conteúdo dos registros é da operação, não do titular;
 *   se um registro contiver dados pessoais do titular, ele deve ser editado/excluído à parte.
 */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user: admin, response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const userId = parseRouteId((await params).id);
    if (!userId) return jsonError(MESSAGES.notFound, 404);

    await db.transaction(async (tx) => {
      const blocked = await checkAdminCanRemoveAccess(tx, admin!.id, userId);
      if (blocked) throw new ApiRouteError(blocked, 409);

      const [deleted] = await tx.delete(users).where(eq(users.id, userId)).returning({ id: users.id });
      if (!deleted) throw new ApiRouteError(MESSAGES.notFound, 404);
    });

    return jsonOk(null, msg('Usuário excluído definitivamente.', 'Usuario eliminado definitivamente.', 'User permanently deleted.'));
  } catch (error) {
    if (error instanceof ApiRouteError) return jsonError(error.apiMessage, error.status);

    console.error('[admin/users:delete]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
