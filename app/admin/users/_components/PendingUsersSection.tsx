'use client';

import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Modal } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { UtilsCard } from '@/src/components/utils/Card';
import { UtilsIf } from '@/src/components/utils/If';
import { UtilsTable } from '@/src/components/utils/Table';
import { FormButton } from '@/src/components/form/Button';
import { formatDate } from '@/src/utils/format';
import { getUsersService, GET_USERS_KEY } from '@/src/resources/user/services/getUsers';
import { useApproveUserLogicData, ApproveUserLogicButton } from '@/src/resources/user/logics/ApproveUser';
import { useRejectUserLogicData, RejectUserLogicComponent } from '@/src/resources/user/logics/RejectUser';
import { EUserStatus } from '@/src/resources/user/enums/UserStatus';
import type { IUser } from '@/src/resources/user/models/User';

function ApproveAction({ user, onDone }: { user: IUser; onDone: () => void }) {
  const approveUserLogicData = useApproveUserLogicData({ userId: user.id, onSuccess: onDone });

  return <ApproveUserLogicButton logicData={approveUserLogicData} />;
}

export function PendingUsersSection() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectingUser, setRejectingUser] = useState<IUser | null>(null);

  const {
    data: pendingUsersData,
    isFetching: pendingUsersIsFetching,
    refetch: pendingUsersRefetch,
  } = useQuery({
    queryKey: GET_USERS_KEY(EUserStatus.PENDING),
    queryFn: ({ signal }) => getUsersService({ signal, query: { status: EUserStatus.PENDING } }),
    refetchOnMount: false,
  });

  const pendingUsers = useMemo(() => pendingUsersData?.data ?? [], [pendingUsersData]);

  function handleApproved() {
    pendingUsersRefetch();
    queryClient.invalidateQueries({ queryKey: GET_USERS_KEY(EUserStatus.APPROVED) });
  }

  const rejectUserLogicData = useRejectUserLogicData({
    userId: rejectingUser?.id ?? 0,
    onSuccess: () => {
      setRejectOpen(false);
      pendingUsersRefetch();
    },
  });

  function openReject(user: IUser) {
    setRejectingUser(user);
    setRejectOpen(true);
  }

  return (
    <UtilsCard>
      <UtilsTable
        rows={pendingUsers}
        rowKey={({ item }) => item.id}
        loading={pendingUsersIsFetching}
        emptyText={t('admin.users.table.pendingEmpty')}
        columns={{
          name: t('admin.users.table.columns.name'),
          email: t('admin.users.table.columns.email'),
          created_at: t('admin.users.table.columns.requestedAt'),
          actions: t('common.table.actionsColumn'),
        }}
        renderCells={{
          name: ({ item }) => (
            <span className="font-medium">
              {item.name}
            </span>
          ),
          email: ({ item }) => (
            <span className="font-mono text-[13px]">
              {item.email}
            </span>
          ),
          created_at: ({ item }) => (
            <span className="text-gray-500 dark:text-gray-400">
              {formatDate(item.created_at, i18n.language)}
            </span>
          ),
          actions: ({ item }) => (
            <div className="flex items-center justify-center gap-1">
              <ApproveAction
                user={item}
                onDone={handleApproved}
              />

              <FormButton
                icon="lucide:x"
                tooltip={t('admin.users.actions.reject')}
                color="red"
                variant="outline"
                onClick={() => openReject(item)}
              />
            </div>
          ),
        }}
      />

      <Modal
        opened={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title={t('admin.users.reject.title')}
        size="md"
        centered
      >
        <UtilsIf condition={!!rejectingUser}>
          {() => (
            <RejectUserLogicComponent
              logicData={rejectUserLogicData}
              userName={rejectingUser!.name}
              onCancel={() => setRejectOpen(false)}
            />
          )}
        </UtilsIf>
      </Modal>
    </UtilsCard>
  );
}
