import { sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { db } from '@/libs/db';

// Sempre executa (nunca é pré-renderizado/cacheado no build).
export const dynamic = 'force-dynamic';

/**
 * Health check para o Docker (`healthcheck` do container do app) e para monitoramento.
 * 200 só quando o app responde E alcança o banco; 503 caso contrário.
 * Não exige autenticação e não expõe detalhes do erro.
 */
export async function GET() {
  const startedAt = Date.now();

  try {
    await db.execute(sql`select 1`);

    return NextResponse.json({ status: 'ok', database: 'ok', latency_ms: Date.now() - startedAt });
  } catch (error) {
    console.error('[health] database unreachable', error);

    return NextResponse.json({ status: 'error', database: 'unreachable' }, { status: 503 });
  }
}
