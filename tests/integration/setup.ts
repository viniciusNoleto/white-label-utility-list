import { afterAll, beforeEach } from 'vitest';
import { sql } from 'drizzle-orm';
import { db, closeDb } from '@/libs/db';
import { clearAllRateLimits } from '@/libs/rate-limit';

beforeEach(async () => {
  await db.execute(sql`
    TRUNCATE TABLE refresh_tokens, access_tokens, list_records, list_columns, list_fields,
      object_fields, objects, internal_list_items, internal_lists, users
    RESTART IDENTITY CASCADE
  `);

  clearAllRateLimits();
});

afterAll(async () => {
  await closeDb();
});
