import 'server-only';

import { NextResponse } from 'next/server';
import { pingDatabaseRepository } from '@/src/resources/health/repositories/pingDatabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  const startedAt = Date.now();

  try {
    await pingDatabaseRepository();

    return NextResponse.json({ status: 'ok', database: 'ok', latency_ms: Date.now() - startedAt });
  } catch (error) {
    console.error('[health] database unreachable', error);

    return NextResponse.json({ status: 'error', database: 'unreachable' }, { status: 503 });
  }
}
