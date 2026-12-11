import 'server-only';

import { pgTable, serial, integer, varchar, boolean, customType } from 'drizzle-orm/pg-core';
import type { IFieldDefaultValue } from '@/src/resources/list-field/models/ListField';
import { internalLists } from './internal-lists';
import { objects } from './objects';

export type ListFieldType = 'text' | 'long_text' | 'date' | 'select' | 'object' | 'number';

// O `jsonb` do Drizzle faz JSON.parse do que o pg já devolveu parseado: o texto "123" voltaria como número.
const defaultValueJsonb = customType<{ data: IFieldDefaultValue; driverData: unknown }>({
  dataType: () => 'jsonb',
  toDriver: value => JSON.stringify(value),
  fromDriver: value => value as IFieldDefaultValue,
});

export const listFields = pgTable('list_fields', {
  id: serial('id').primaryKey(),
  key: varchar('key', { length: 100 }).notNull().unique(),
  label: varchar('label', { length: 150 }).notNull(),
  type: varchar('type', { length: 20 }).notNull().$type<ListFieldType>(),
  required: boolean('required').notNull().default(false),
  mask: varchar('mask', { length: 100 }),
  default_value: defaultValueJsonb('default_value'),
  internal_list_id: integer('internal_list_id').references(() => internalLists.id),
  object_id: integer('object_id').references(() => objects.id),
  position: integer('position').notNull().default(0),
});
