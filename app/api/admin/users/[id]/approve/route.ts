import { eq } from 'drizzle-orm';
import { db } from '@/libs/db';
import { users } from '@/db/schema';
import { requireApiAdmin } from '@/libs/auth/dal';
import { jsonOk, jsonError, msg, MESSAGES, parseRouteId } from '@/libs/api';
import { EUserStatus } from '@/src/resources/user/enums/UserStatus';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const userId = parseRouteId((await params).id);
    if (!userId) return jsonError(MESSAGES.notFound, 404);

    const [updated] = await db
      .update(users)
      .set({ status: EUserStatus.APPROVED, updated_at: new Date() })
      .where(eq(users.id, userId))
      .returning({ id: users.id, name: users.name, email: users.email, role: users.role, status: users.status });

    if (!updated) return jsonError(MESSAGES.notFound, 404);

    return jsonOk(updated, msg('Usuário aprovado com sucesso.', 'Usuario aprobado con éxito.', 'User approved successfully.'));
  } catch (error) {
    console.error('[admin/users:approve]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
