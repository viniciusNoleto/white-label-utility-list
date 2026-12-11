import 'server-only';

import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';
import { readDatabaseEnv } from '@/libs/env';

// O `next build` avalia as rotas sem banco nem .env; o Pool só conecta na primeira query.
const isBuildPhase = process.env.NEXT_PHASE === 'phase-production-build';

type Database = ReturnType<typeof drizzle<typeof schema>>;

const globalForDb = globalThis as typeof globalThis & { __wlulPool?: Pool; __wlulDb?: Database };

const pool = globalForDb.__wlulPool ??= new Pool(isBuildPhase ? {} : readDatabaseEnv());

export const db: Database = globalForDb.__wlulDb ??= drizzle(pool, { schema });

export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

export type DbExecutor = Database | Transaction;

export function closeDb() {
  return pool.end();
}

export function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;

  return (error as { code?: string }).code === '23505' || isUniqueViolation((error as { cause?: unknown }).cause);
}

export class TransactionAbort<R extends string> extends Error {
  constructor(public readonly reason: R) {
    super(`transaction aborted: ${reason}`);
  }
}

export function abortReason<R extends string>(error: unknown): R | null {
  return error instanceof TransactionAbort ? (error.reason as R) : null;
}
