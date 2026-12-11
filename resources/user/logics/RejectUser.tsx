'use client';

import { useMutation } from '@tanstack/react-query';
import { notifications } from '@mantine/notifications';
import { useTranslation } from 'react-i18next';
import { FormButton } from '@/src/components/form/Button';
import { resolveApiMessage } from '@/src/utils/apiMessage';
import { rejectUserService } from '../services/rejectUser';

export function useRejectUserLogicData({ userId, onSuccess }: { userId: number; onSuccess: () => void }) {
  const { i18n, t } = useTranslation();

  const rejectUserMutation = useMutation({
    mutationFn: () => rejectUserService({ userId }),
    onSuccess: (res) => {
      notifications.show({ message: resolveApiMessage(res.message, i18n.language), color: 'green' });
      onSuccess();
    },
    onError: (err: any) => {
      notifications.show({
        title: t('common.notifications.errorTitle'),
        message: err?.message ? resolveApiMessage(err.message, i18n.language) : t('admin.users.notifications.rejectError'),
        color: 'red',
      });
    },
  });

  return { rejectUserMutation };
}

export function RejectUserLogicComponent({ logicData, userName, onCancel }: { logicData: ReturnType<typeof useRejectUserLogicData>; userName: string; onCancel: () => void }) {
  const { t } = useTranslation();

  const {
    rejectUserMutation: { mutate: rejectUser, isPending: rejectUserIsPending },
  } = logicData;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-gray-600 text-sm dark:text-gray-400">
        {t('admin.users.reject.confirm', { name: userName })}
      </p>

      <div className="flex justify-end gap-2">
        <FormButton
          variant="subtle"
          color="gray"
          onClick={onCancel}
          disabled={rejectUserIsPending}
        >
          {t('common.actions.cancel')}
        </FormButton>

        <FormButton
          color="red"
          loading={rejectUserIsPending}
          onClick={() => rejectUser()}
        >
          {t('admin.users.actions.reject')}
        </FormButton>
      </div>
    </div>
  );
}
