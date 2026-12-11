import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@iconify/react';

import { UtilsFor } from '@/src/components/utils/For';
import { FormButton, type FormButtonProps } from '../form/Button';
import { UtilsIf } from './If';
import { LoadingOverlay, Pagination, Select } from '@mantine/core';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DraggableSyntheticListeners,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// Cor opaca por célula (não no <tr>): as células sticky mudam de cor junto e não empilham camadas translúcidas.
const ROW_CELL_HOVER = 'group-hover:bg-[#f3f6fa] dark:group-hover:bg-[#1c2433]';

const HEADER_CELL_BG = 'bg-[#f7f6f2] dark:bg-[#1b2230]';

const HEADER_CELL = 'px-5 py-3 text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-[0.08em] whitespace-nowrap border-y border-gray-200 dark:border-neutral-800';

const BODY_CELL_BORDER = 'border-b border-gray-100 dark:border-neutral-800';

export type TableProps<T extends object, U extends Record<string, string>> = {
  title?: string;
  rows: T[];
  columns: U;
  loading?: boolean;
  emptyText?: string;
  alias?: React.ReactNode;
  rowKey?: TableRowKey<T>;
  actions?: TableActions<T>;
  renderCells?: TableRenderCells<T, U>;
  onReorder?: (ctx: { item: T; index: number; newIndex: number }) => void;
  showRowNumber?: boolean;
  paginationPosition?: 'top' | 'bottom';
} & (
  {
    lastPage: number;
    page: number;
    perPage: number;
    setPage: (page: number) => void;
    perPageOptions?: number[];
    setPerPage?: (perPage: number) => void;
  } | {
    lastPage?: never;
    page?: never;
    perPage?: never;
    setPage?: never;
    perPageOptions?: never;
    setPerPage?: never;
  }
);

const DEFAULT_PER_PAGE_OPTIONS = [10, 15, 25, 50, 100];

const ROW_NUMBER_FIELD = '__row_number';

const TableDragHandleContext = React.createContext<TableDragHandleContextValue | null>(null);

export function UtilsTableDragHandle() {
  const dragHandle = React.useContext(TableDragHandleContext);

  return (
    <button
      type="button"
      ref={dragHandle?.setActivatorNodeRef}
      className="inline-flex items-center justify-center p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-grab active:cursor-grabbing touch-none"
      {...dragHandle?.attributes}
      {...dragHandle?.listeners}
    >
      <Icon
        icon="lucide:grip-vertical"
        className="w-4 h-4"
      />
    </button>
  );
}

export function UtilsTable<T extends object, U extends Record<string, string>>({
  title = '',
  columns,
  rows,
  loading = false,
  emptyText,
  lastPage,
  page,
  perPage,
  alias,
  setPage,
  perPageOptions = DEFAULT_PER_PAGE_OPTIONS,
  setPerPage,
  rowKey,
  actions,
  renderCells,
  onReorder,
  showRowNumber = false,
  paginationPosition = 'bottom',
}: TableProps<T, U>) {
  const { t } = useTranslation();

  const showActions = useMemo(() => actions && (typeof actions === 'function' || actions.length > 0), [actions]);

  const rowNumberOffset = useMemo(() => (page && perPage ? (page - 1) * perPage : 0), [page, perPage]);

  const _columns = useMemo(() => {
    const entries = Object.entries(columns).map(([field, label]) => ({ field, label }));
    const orderIdx = entries.findIndex(({ field }) => field === 'order');

    if (orderIdx > 0) {
      const [orderColumn] = entries.splice(orderIdx, 1);
      entries.unshift(orderColumn);
    }

    if (showRowNumber) {
      entries.unshift({ field: ROW_NUMBER_FIELD, label: '#' });
    }

    return entries;
  }, [columns, showRowNumber]);

  const colCount = useMemo(() => _columns.length + (showActions ? 1 : 0), [_columns, showActions]);

  const rowIds = useMemo(() => rows.map((row, rowIdx) => (rowKey?.({ item: row, index: rowIdx }) ?? rowIdx) as string | number), [rows, rowKey]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = rowIds.indexOf(active.id as string | number);
    const newIndex = rowIds.indexOf(over.id as string | number);
    if (oldIndex === -1 || newIndex === -1) return;

    onReorder?.({ item: rows[oldIndex], index: oldIndex, newIndex });
  }

  const renderRowCells = (row: T, rowIdx: number) => (
    <>
      <UtilsFor
        each={_columns}
        eachKey={({item: column}) => column.field}
      >
        {({item: column}) => (
          <td className={`px-5 py-3.5 text-sm text-gray-800 dark:text-gray-200 whitespace-nowrap ${BODY_CELL_BORDER} ${column.field === 'actions' || column.field === ROW_NUMBER_FIELD ? 'text-center' : ''} ${column.field === ROW_NUMBER_FIELD ? 'sticky left-0 z-1 bg-white dark:bg-neutral-900 font-mono text-xs text-gray-400 dark:text-gray-500 tabular' : ''} ${ROW_CELL_HOVER}`}>
            {
              renderCells && renderCells[column.field] ?
                renderCells[column.field]!({
                  item: row,
                  index: rowIdx,
                })
                  : column.field === ROW_NUMBER_FIELD ?
                    rowNumberOffset + rowIdx + 1
                    :
                    (row as any)[column.field]
            }
          </td>
        )}
      </UtilsFor>

      {showActions ? (
        <td className={`px-5 py-2.5 text-center sticky right-0 z-1 bg-white dark:bg-neutral-900 ${BODY_CELL_BORDER} ${ROW_CELL_HOVER}`}>
          <div className="flex items-center justify-center gap-2">
            <UtilsFor each={typeof actions === 'function' ? actions({ item: row, index: rowIdx }) : (actions || [])}>
              {({item: action}) => (
                <FormButton
                  {...action}
                  variant="outline"
                  aria-label={action.label}
                  label={action.icon ? undefined : action.label}
                  tooltip={action.label}
                  onClick={() => action.onClick?.({ item: row, index: rowIdx })}
                />
              )}
            </UtilsFor>
          </div>
        </td>
      ) : null}
    </>
  );

  const emptyRow = (
    <tr>
      <td
        colSpan={colCount}
        className="px-6 py-14 text-center text-sm text-gray-500 dark:text-gray-400"
      >
        <div className="flex flex-col items-center gap-3">
          <span className="flex items-center justify-center w-11 h-11 rounded-full border border-dashed border-gray-300 text-gray-400 dark:border-neutral-700 dark:text-gray-500">
            <Icon
              icon="lucide:folder-search"
              className="w-5 h-5"
            />
          </span>

          {emptyText ?? t('common.table.emptyDefault')}
        </div>
      </td>
    </tr>
  );

  const table = (
    <table className="w-max min-w-full text-left border-separate border-spacing-0">
      <thead>
        <tr>
          <UtilsFor
            each={_columns}
            eachKey={({item: column}) => column.field}
          >
            {({item: column}) => (
              <th
                key={column.field}
                scope="col"
                className={`${HEADER_CELL} ${HEADER_CELL_BG} ${column.field === 'actions' || column.field === ROW_NUMBER_FIELD ? 'text-center' : ''} ${column.field === ROW_NUMBER_FIELD ? 'sticky left-0 z-[1]' : ''}`}
              >
                {column.field === 'order' ? null : column.label}
              </th>
            )}
          </UtilsFor>

          {showActions ? (
            <th
              scope="col"
              className={`${HEADER_CELL} text-center sticky right-0 z-[1] ${HEADER_CELL_BG}`}
            >
              {t('common.table.actionsColumn')}
            </th>
          ) : null}
        </tr>
      </thead>

      <tbody>
        <UtilsFor
          each={rows}
          eachKey={({ index: rowIdx }) => rowIds[rowIdx]}
          empty={emptyRow}
        >
          {({item: row, index: rowIdx}) => (
            onReorder ? (
              <SortableTableRow id={rowIds[rowIdx]}>
                {renderRowCells(row, rowIdx)}
              </SortableTableRow>
            ) : (
              <tr className="group">
                {renderRowCells(row, rowIdx)}
              </tr>
            )
          )}
        </UtilsFor>
      </tbody>
    </table>
  );

  const paginationSection = (
    <UtilsIf condition={!!(setPerPage || (lastPage && lastPage > 1))}>
      {() => (
        <div className={`flex items-center justify-between gap-4 ${paginationPosition === 'top' ? 'pb-4' : 'pt-4'}`}>
          <UtilsIf condition={!!setPerPage}>
            {() => (
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                  {t('common.table.perPage')}
                </span>

                <Select
                  data={perPageOptions.map(String)}
                  value={String(perPage)}
                  onChange={value => value && setPerPage?.(Number(value))}
                  allowDeselect={false}
                  comboboxProps={{ width: 'max-content', position: 'bottom-start' }}
                  w={80}
                  size="xs"
                />
              </div>
            )}
          </UtilsIf>

          <UtilsIf condition={!!(lastPage && lastPage > 1)}>
            {() => (
              <Pagination
                total={lastPage ?? 0}
                value={page ?? 1}
                onChange={page => setPage?.(page)}
                color="primary"
              />
            )}
          </UtilsIf>
        </div>
      )}
    </UtilsIf>
  );

  return (
    <section className="flex flex-col gap-2">
      <UtilsIf condition={title}>
        {() => (
          <section className="flex items-center justify-between gap-4 px-2">
            <span className="font-serif text-lg font-semibold">{title}</span>

            {alias}
          </section>
        )}
      </UtilsIf>

      <section className="flex flex-col relative">
        <LoadingOverlay
          visible={loading}
          zIndex={2}
          overlayProps={{ blur: 2 }}
          loaderProps={{ color: 'primary', type: 'bars' }}
        />

        <UtilsIf condition={paginationPosition === 'top'}>
          {() => paginationSection}
        </UtilsIf>

        <section className="overflow-x-auto">
          <UtilsIf
            cases={[
              {
                condition: !!onReorder,
                content: () => (
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext
                      items={rowIds}
                      strategy={verticalListSortingStrategy}
                    >
                      {table}
                    </SortableContext>
                  </DndContext>
                ),
              },
              {
                content: () => table,
              },
            ]}
          />
        </section>

        <UtilsIf condition={paginationPosition === 'bottom'}>
          {() => paginationSection}
        </UtilsIf>
      </section>
    </section>
  );
}

function SortableTableRow({ id, children }: { id: string | number; children: React.ReactNode }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const dragHandleValue = useMemo(() => ({ attributes, listeners, setActivatorNodeRef }), [attributes, listeners, setActivatorNodeRef]);

  return (
    <tr
      ref={setNodeRef}
      style={style}
      className={`group ${isDragging ? 'relative z-10 bg-white dark:bg-neutral-900 shadow-lg' : ''}`}
    >
      <TableDragHandleContext.Provider value={dragHandleValue}>
        {children}
      </TableDragHandleContext.Provider>
    </tr>
  );
}

type TableDragHandleContextValue = {
  attributes: React.HTMLAttributes<HTMLElement>;
  listeners: DraggableSyntheticListeners;
  setActivatorNodeRef: (node: HTMLElement | null) => void;
};

type TableRenderCells<T extends object, U extends Record<string, string>> = Partial<Record<keyof U, (ctx: { item: T, index: number }) => React.ReactNode|string>>;

type TableRowKey<T extends object> = (ctx: { item: T, index: number }) => React.Key;

type TableAction<T extends object> = Omit<FormButtonProps, 'onClick'> & {
  label?: string;
  icon?: string;
  onClick?: (ctx: { item: T, index: number }) => void;
}

type TableActions<T extends object> = TableAction<T>[] | ((ctx: { item: T, index: number }) => TableAction<T>[]);
