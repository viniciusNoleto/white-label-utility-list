'use client';

import { useMutation } from '@tanstack/react-query';
import { notifications } from '@mantine/notifications';
import { useTranslation } from 'react-i18next';
import { FormButton } from '@/src/components/form/Button';
import { resolveApiMessage } from '@/src/utils/apiMessage';
import { syncObjectFieldsService } from '../services/syncObjectFields';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';
import { ObjectPartsEditor, objectFieldsToPartDrafts, useObjectPartsValidatedFormState } from './ObjectPartsEditor';
import type { ObjectModel } from '../models/Object';
import type { InternalList } from '@/src/resources/internal-list/models/InternalList';

export function useUpdateObjectPartsLogicData({ object, onSuccess }: { object: ObjectModel; onSuccess: () => void }) {
  const { t, i18n } = useTranslation();
  const updateObjectPartsValidatedFormState = useObjectPartsValidatedFormState();

  const updateObjectPartsMutation = useMutation({
    mutationFn: () => syncObjectFieldsService({
      objectId: object.id,
      body: {
        fields: updateObjectPartsValidatedFormState.state.parts.map(part => ({
          id: part.id,
          key: part.key.trim(),
          label: part.label.trim(),
          type: part.type,
          required: part.required,
          full_width: part.full_width,
          mask: part.type === EListFieldType.TEXT ? (part.mask.trim() || null) : null,
          internal_list_id: part.type === EListFieldType.SELECT ? part.internal_list_id : null,
        })),
      },
    }),
    onSuccess: () => {
      notifications.show({ message: t('admin.settings.objects.parts.notifications.saveSuccess'), color: 'green' });
      onSuccess();
    },
    onError: (err: any) => {
      notifications.show({
        title: t('common.notifications.errorTitle'),
        message: err?.message ? resolveApiMessage(err.message, i18n.language) : t('admin.settings.objects.parts.notifications.saveError'),
        color: 'red',
      });
    },
  });

  function updateObjectPartsReset() {
    updateObjectPartsValidatedFormState.setState({ parts: objectFieldsToPartDrafts(object.fields) });
    updateObjectPartsValidatedFormState.setErrors({});
  }

  return {
    updateObjectPartsValidatedFormState,
    updateObjectPartsMutation,
    updateObjectPartsReset,
  };
}

export function UpdateObjectPartsLogicComponent({
  logicData,
  internalLists,
  onCancel,
}: {
  logicData: ReturnType<typeof useUpdateObjectPartsLogicData>;
  internalLists: InternalList[];
  onCancel: () => void;
}) {
  const { t } = useTranslation();

  const {
    updateObjectPartsValidatedFormState,
    updateObjectPartsMutation: { mutate: saveObjectParts, isPending: updateObjectPartsIsPending },
  } = logicData;

  async function submit() {
    if (!await updateObjectPartsValidatedFormState.validate()) return;

    saveObjectParts();
  }

  return (
    <div className="flex flex-col gap-6">
      <ObjectPartsEditor
        validatedFormState={updateObjectPartsValidatedFormState}
        internalLists={internalLists}
      />

      <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
        <FormButton
          variant="subtle"
          color="gray"
          onClick={onCancel}
          disabled={updateObjectPartsIsPending}
        >
          {t('common.actions.cancel')}
        </FormButton>

        <FormButton
          color="primary"
          loading={updateObjectPartsIsPending}
          onClick={submit}
        >
          {t('admin.settings.objects.parts.actions.save')}
        </FormButton>
      </div>
    </div>
  );
}
