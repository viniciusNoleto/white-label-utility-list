import 'server-only';

import { sql } from 'drizzle-orm';
import { db } from '@/db/client';

export async function pingDatabaseRepository() {
  await db.execute(sql`select 1`);
}
