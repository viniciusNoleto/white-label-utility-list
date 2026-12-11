'use client';

import * as yup from 'yup';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@iconify/react';
import { Tooltip } from '@mantine/core';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { UtilsFor } from '@/src/components/utils/For';
import { UtilsIf } from '@/src/components/utils/If';
import { FormButton } from '@/src/components/form/Button';
import { FormTextInput } from '@/src/components/form/TextInput';
import { FormSelect } from '@/src/components/form/Select';
import { FormSegmentedControl } from '@/src/components/form/SegmentedControl';
import { useValidatedFormState } from '@/src/utils/state';
import { EListFieldType, OBJECT_FIELD_TYPES } from '@/src/resources/list-field/enums/ListFieldType';
import type { IObjectField } from '../models/Object';
import type { InternalList } from '@/src/resources/internal-list/models/InternalList';
import { cn } from '@/src/libs/utils';
import { isValidMask } from '@/src/shared/utils/mask';

export type ObjectPartDraft = {
  localId: string;
  id: number | null;
  key: string;
  label: string;
  type: `${EListFieldType}`;
  required: boolean;
  full_width: boolean;
  mask: string;
  internal_list_id: number | null;
};

type ObjectPartsForm = { parts: ObjectPartDraft[] };

const PART_WIDTH_OPTIONS = [
  { value: 'auto', icon: 'lucide:columns-2' },
  { value: 'full', icon: 'lucide:rectangle-horizontal' },
] as const;

let partLocalIdCounter = 0;

function partHasExtraField(type: `${EListFieldType}`) {
  return type === EListFieldType.SELECT || type === EListFieldType.TEXT;
}

export function createEmptyObjectPart(): ObjectPartDraft {
  partLocalIdCounter += 1;

  return {
    localId: `new-${partLocalIdCounter}`,
    id: null,
    key: '',
    label: '',
    type: EListFieldType.TEXT,
    required: false,
    full_width: false,
    mask: '',
    internal_list_id: null,
  };
}

export function objectFieldsToPartDrafts(fields: IObjectField[]): ObjectPartDraft[] {
  return [...fields]
    .sort((a, b) => a.position - b.position)
    .map(field => ({
      localId: `existing-${field.id}`,
      id: field.id,
      key: field.key,
      label: field.label,
      type: field.type,
      required: field.required,
      full_width: field.full_width,
      mask: field.mask ?? '',
      internal_list_id: field.internal_list_id,
    }));
}

export function useObjectPartsValidatedFormState() {
  const { t } = useTranslation();

  const objectPartsSchema: yup.ObjectSchema<ObjectPartsForm> = useMemo(() => yup.object({
    parts: yup.array(yup.object({
      localId: yup.string().defined(),
      id: yup.number().nullable().defined(),
      label: yup.string().default('').trim()
        .required(t('admin.settings.objects.parts.validation.labelRequired'))
        .max(150, t('admin.settings.objects.parts.validation.labelMax')),
      key: yup.string().default('').trim()
        .required(t('admin.settings.objects.parts.validation.keyRequired'))
        .matches(/^[a-z0-9_]+$/, t('admin.settings.objects.parts.validation.keyFormat'))
        .max(100, t('admin.settings.objects.parts.validation.keyMax')),
      type: yup.mixed<`${EListFieldType}`>().oneOf(OBJECT_FIELD_TYPES).defined(),
      required: yup.boolean().defined(),
      full_width: yup.boolean().defined(),
      mask: yup.string().default('').trim()
        .test('mask', t('admin.settings.fields.validation.maskInvalid'), value => !value || isValidMask(value)),
      internal_list_id: yup.number().nullable().defined().when('type', {
        is: EListFieldType.SELECT,
        then: schema => schema.required(t('admin.settings.objects.parts.validation.internalListRequired')),
      }),
    })).default([]).test('unique-keys', function (parts) {
      const seen = new Set<string>();
      const errors: yup.ValidationError[] = [];

      parts?.forEach((part, index) => {
        const key = part.key.trim();
        if (!key) return;

        if (seen.has(key)) errors.push(this.createError({ path: `${this.path}[${index}].key`, message: t('admin.settings.objects.parts.validation.keyDuplicated') }));
        seen.add(key);
      });

      return errors.length === 0 || new yup.ValidationError(errors);
    }),
  }), [t]);

  return useValidatedFormState(objectPartsSchema);
}

export function ObjectPartsEditor({
  validatedFormState,
  internalLists,
}: {
  validatedFormState: ReturnType<typeof useObjectPartsValidatedFormState>;
  internalLists: InternalList[];
}) {
  const { t } = useTranslation();

  const { state: { parts }, setValue, setErrors, field: partsField } = validatedFormState;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function setParts(nextParts: ObjectPartDraft[]) {
    setValue('parts', nextParts);
    setErrors({});
  }

  function updatePart(index: number, changes: Partial<ObjectPartDraft>) {
    setValue(`parts.${index}`, { ...parts[index], ...changes });
  }

  function addPart() {
    setValue('parts', [...parts, createEmptyObjectPart()]);
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;

    const oldIndex = parts.findIndex(part => part.localId === active.id);
    const newIndex = parts.findIndex(part => part.localId === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    setParts(arrayMove(parts, oldIndex, newIndex));
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
          {t('admin.settings.objects.parts.label')}
        </span>

        <FormButton
          variant="default"
          size="xs"
          leftIcon="lucide:plus"
          onClick={addPart}
        >
          {t('admin.settings.objects.parts.actions.add')}
        </FormButton>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={parts.map(part => part.localId)}
          strategy={verticalListSortingStrategy}
        >
          <div className="flex flex-col gap-3">
            <UtilsFor
              each={parts}
              eachKey={({ item }) => item.localId}
              empty={(
                <div className="px-4 py-5 text-center text-sm text-gray-400 border border-dashed border-gray-200 dark:border-neutral-700 rounded-sm">
                  {t('admin.settings.objects.parts.empty')}
                </div>
              )}
            >
              {({ item: part, index }) => (
                <SortablePart id={part.localId}>
                  {dragHandle => (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          {dragHandle}

                          <span className="text-xs font-medium text-gray-400">
                            {`#${index + 1}`}
                          </span>

                          <UtilsIf condition={part.type !== EListFieldType.LONG_TEXT}>
                            {() => (
                              <FormSegmentedControl
                                size="xs"
                                value={part.full_width ? 'full' : 'auto'}
                                onChange={value => updatePart(index, { full_width: value === 'full' })}
                                data={PART_WIDTH_OPTIONS.map(option => ({
                                  value: option.value,
                                  label: (
                                    <Tooltip
                                      label={t(`admin.settings.objects.parts.width.${option.value}`)}
                                      withArrow
                                    >
                                      <Icon
                                        icon={option.icon}
                                        className="w-3.5 h-3.5"
                                        aria-label={t(`admin.settings.objects.parts.width.${option.value}`)}
                                      />
                                    </Tooltip>
                                  ),
                                }))}
                                classNames={{ root: 'ml-1.5', label: 'flex items-center px-1.5 py-1' }}
                              />
                            )}
                          </UtilsIf>
                        </div>

                        <div className="flex items-center gap-1">
                          <FormButton
                            icon="lucide:asterisk"
                            tooltip={t('admin.settings.objects.fields.required.label')}
                            variant={part.required ? 'light' : 'subtle'}
                            color={part.required ? 'primary' : 'gray'}
                            onClick={() => updatePart(index, { required: !part.required })}
                          />

                          <FormButton
                            icon="lucide:trash-2"
                            tooltip={t('common.actions.delete')}
                            variant="subtle"
                            color="red"
                            onClick={() => setParts(parts.filter(item => item.localId !== part.localId))}
                          />
                        </div>
                      </div>

                      <div className="form-grid">
                        <FormTextInput
                          placeholder={t('admin.settings.objects.fields.label.placeholder')}
                          {...partsField(`parts.${index}.label`)}
                          className={partHasExtraField(part.type) ? "col-span-12 sm:col-span-6" : "col-span-12 sm:col-span-5"}
                        />

                        <FormTextInput
                          placeholder={t('admin.settings.objects.fields.key.placeholder')}
                          {...partsField(`parts.${index}.key`)}
                          disabled={part.id !== null}
                          className={cn("font-mono", partHasExtraField(part.type) ? "col-span-12 sm:col-span-6" : "col-span-6 sm:col-span-4")}
                        />

                        <FormSelect
                          data={OBJECT_FIELD_TYPES.map(value => ({ value, label: t(`admin.settings.fields.types.${value}`) }))}
                          value={part.type}
                          onChange={value => updatePart(index, { type: (value ?? EListFieldType.TEXT) as `${EListFieldType}`, full_width: false })}
                          clearable={false}
                          className={partHasExtraField(part.type) ? "col-span-12 sm:col-span-6" : "col-span-6 sm:col-span-3"}
                        />

                        <UtilsIf condition={part.type === EListFieldType.SELECT}>
                          {() => (
                            <FormSelect
                              placeholder={t('admin.settings.fields.internalList.placeholder')}
                              data={internalLists}
                              valueField="id"
                              labelField="name"
                              {...partsField(`parts.${index}.internal_list_id`)}
                              onChange={value => setValue(`parts.${index}.internal_list_id`, value ? Number(value) : null)}
                              className="col-span-12 sm:col-span-6"
                            />
                          )}
                        </UtilsIf>

                        <UtilsIf condition={part.type === EListFieldType.TEXT}>
                          {() => (
                            <FormTextInput
                              placeholder={t('admin.settings.objects.fields.mask.placeholder')}
                              {...partsField(`parts.${index}.mask`)}
                              className="col-span-12 sm:col-span-6 font-mono"
                            />
                          )}
                        </UtilsIf>
                      </div>
                    </>
                  )}
                </SortablePart>
              )}
            </UtilsFor>
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}

function SortablePart({ id, children }: { id: string; children: (dragHandle: React.ReactNode) => React.ReactNode }) {
  const { t } = useTranslation();

  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const dragHandle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      className="inline-flex items-center justify-center p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-grab active:cursor-grabbing touch-none"
      {...attributes}
      {...listeners}
      aria-label={t('admin.settings.objects.parts.actions.reorder')}
    >
      <Icon
        icon="lucide:grip-vertical"
        className="w-4 h-4"
      />
    </button>
  );

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn('flex flex-col gap-3 p-3 rounded-sm border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900', isDragging && 'relative z-10 shadow-lg')}
    >
      {children(dragHandle)}
    </div>
  );
}
