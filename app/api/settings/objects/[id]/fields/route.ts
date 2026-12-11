import 'server-only';

import { requireApiAdmin } from '@/libs/auth/session';
import { jsonOk, jsonError, msg, MESSAGES, parseRouteId } from '@/libs/api';
import { isRateLimited, rateLimitResponse } from '@/libs/rateLimiter';
import { FIELD_REFERENCE_MESSAGES, INVALID_PARTS, parseObjectFieldDrafts } from '@/libs/settings';
import { updateObjectFieldsRepository } from '@/src/resources/object/repositories/updateObjectFields';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const retryAfter = await isRateLimited(request, { scope: 'PUT /api/settings/objects/[id]/fields' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const objectId = parseRouteId((await params).id);
    if (!objectId) return jsonError(MESSAGES.notFound, 404);

    const body = await request.json().catch(() => null);
    const parsed = parseObjectFieldDrafts(body?.fields);
    if ('error' in parsed) return jsonError(parsed.error, 422);

    const result = await updateObjectFieldsRepository(objectId, parsed.drafts);

    if (!result.ok) {
      if (result.reason === 'not_found') return jsonError(MESSAGES.notFound, 404);
      if (result.reason === 'conflict') return jsonError(MESSAGES.conflict, 409);

      return jsonError(result.reason === 'invalid_parts' ? INVALID_PARTS : FIELD_REFERENCE_MESSAGES[result.reason], 422);
    }

    return jsonOk(result.fields, msg('Partes do objeto salvas com sucesso.', 'Partes del objeto guardadas con éxito.', 'Object parts saved successfully.'));
  } catch (error) {
    console.error('[settings/objects/fields:put]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
