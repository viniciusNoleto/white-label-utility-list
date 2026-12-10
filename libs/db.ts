import 'server-only';

import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '../db/schema';
import { readDatabaseEnv } from './env';

// Durante o `next build` os módulos de rota são avaliados sem acesso ao banco
// (e, no Dockerfile de deploy, sem o .env). O Pool do `pg` só conecta na primeira
// query, então nessa fase basta não validar; em runtime a validação falha cedo.
const isBuildPhase = process.env.NEXT_PHASE === 'phase-production-build';

const pool = new Pool(isBuildPhase ? {} : readDatabaseEnv());

export const db = drizzle(pool, { schema });

/** Transação do Drizzle — mesmo tipo que `db.transaction(async tx => ...)` entrega. */
export type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Qualquer coisa que execute queries: a conexão principal ou uma transação em andamento. */
export type DbExecutor = typeof db | DbTransaction;

/** Fecha o pool — usado por scripts (seed, limpeza) e testes de integração. */
export function closeDb() {
  return pool.end();
}

/** Postgres `unique_violation` — permite responder 409 em vez de 500 quando um check-then-insert perde a corrida. */
export function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === '23505'
    || (typeof error === 'object' && error !== null && isUniqueViolation((error as { cause?: unknown }).cause));
}
