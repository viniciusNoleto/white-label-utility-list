# Tabela — `UtilsTable`

`import { UtilsTable, UtilsTableDragHandle } from '@/src/components/utils/Table';`

Use sempre para dados tabulares (nunca `<table>` manual). Já trata loading (`LoadingOverlay`), vazio (`emptyText`) e tooltip das ações.

## Props

| Prop | Uso |
|---|---|
| `rows`, `rowKey` | Dados e chave estável (`({ item }) => item.id`). |
| `columns` | `{ campo: 'Rótulo' }`. Define quais colunas aparecem e em que ordem. |
| `renderCells` | `{ campo: ({ item, index }) => ReactNode }` — só as células listadas; as demais mostram o valor bruto. |
| `actions` | Array (ou função por linha) de props do `FormButton` + `onClick({ item, index })`. |
| `title`, `alias` | Título e slot à direita dele (botões). |
| `loading`, `emptyText`, `showRowNumber` | — |
| `page`, `lastPage`, `perPage`, `setPage` (+ `perPageOptions`, `setPerPage`, `paginationPosition`) | Paginação: os quatro primeiros vêm **todos juntos ou nenhum**. `setPage` sempre seguido de `refetch()` (`paginated-list.md`). |
| `onReorder` | Arrastar-e-soltar das linhas (ver abaixo). |

## Regras

- Botões de ação de linha: sempre `variant: 'outline'`, com `tooltip`/`label`. A coluna `actions` é centralizada pelo componente; se renderizar botões manualmente nela, use `justify-center`.
- Coluna `order` (alça de arraste): declare primeiro em `columns` com label `''`; o componente a põe na frente e sem título.

```tsx
<UtilsTable
  rows={fields}
  rowKey={({ item }) => item.id}
  columns={{ order: '', label: t('...label'), actions: t('common.table.actionsColumn') }}
  renderCells={{ order: () => <UtilsTableDragHandle /> }}
  onReorder={({ index, newIndex }) => reorderFields(index, newIndex)}
  actions={() => [
    {
      variant: 'outline',
      icon: 'lucide:pencil',
      tooltip: t('common.actions.edit'),
      onClick: ({ item }) => openUpdate(item),
    },
    {
      variant: 'outline',
      color: 'red',
      icon: 'lucide:trash-2',
      tooltip: t('common.actions.delete'),
      onClick: ({ item }) => openDelete(item),
    },
  ]}
/>
```

## Reordenação (`onReorder`) — sempre otimista

A tabela só notifica `{ item, index, newIndex }`; quem chama recalcula as posições e persiste. A nova ordem aparece **antes** da requisição (`setQueryData` no `onMutate`), com rollback no `onError`. Nunca dependa só do `refetch()` (a ordem antiga "pisca").

Uma única mutation com o lote, para o endpoint de reorder (`{ changes: [{ id, position }] }`, aplicado numa transação):

```tsx
const reorderMutation = useMutation({
  mutationFn: (changes: ReorderListFieldsServicePayload['changes']) => reorderListFieldsService({ body: { changes } }),
  onMutate: async (changes) => {
    await queryClient.cancelQueries({ queryKey: GET_LIST_FIELDS_KEY });

    const previous = queryClient.getQueryData<AppApiResponse<IListField[]>>(GET_LIST_FIELDS_KEY);
    const positionById = new Map(changes.map(({ id, position }) => [id, position]));

    queryClient.setQueryData<AppApiResponse<IListField[]>>(GET_LIST_FIELDS_KEY, old => old && ({
      ...old,
      data: old.data.map(field => positionById.has(field.id) ? { ...field, position: positionById.get(field.id)! } : field),
    }));

    return { previous };
  },
  onError: (err, _changes, context) => {
    if (context?.previous) queryClient.setQueryData(GET_LIST_FIELDS_KEY, context.previous);
  },
  onSettled: () => fieldsRefetch(),
});

function reorderFields(fromIndex: number, toIndex: number) {
  const reordered = [...fields];
  const [moved] = reordered.splice(fromIndex, 1);
  reordered.splice(toIndex, 0, moved);

  const changes = reordered
    .map((field, position) => ({ id: field.id, position, changed: field.position !== position }))
    .filter(change => change.changed)
    .map(({ id, position }) => ({ id, position }));

  if (changes.length > 0) reorderMutation.mutate(changes);
}
```
