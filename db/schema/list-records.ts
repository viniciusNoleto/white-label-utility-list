import { pgTable, serial, integer, jsonb, timestamp, index } from 'drizzle-orm/pg-core';
import { users } from './users';

export const listRecords = pgTable('list_records', {
  id: serial('id').primaryKey(),
  values: jsonb('values').$type<Record<string, any>>().notNull(),
  // SET NULL: excluir um usuário (ex: pedido de exclusão de dados — LGPD) não apaga os registros que ele criou.
  created_by: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
  created_at: timestamp('created_at').notNull().defaultNow(),
  updated_at: timestamp('updated_at').notNull().defaultNow(),
}, table => [
  index('list_records_created_at_idx').on(table.created_at),
]);
