import { afterAll, beforeEach } from 'vitest';
import { sql } from 'drizzle-orm';
import { db, closeDb } from '@/db/client';
import { clearInMemoryRateLimits } from '@/libs/rateLimiter';

beforeEach(async () => {
  await db.execute(sql`
    TRUNCATE TABLE refresh_tokens, access_tokens, list_records, list_columns, list_fields,
      object_fields, objects, internal_list_items, internal_lists, users
    RESTART IDENTITY CASCADE
  `);

  clearInMemoryRateLimits();
});

afterAll(async () => {
  await closeDb();
});
