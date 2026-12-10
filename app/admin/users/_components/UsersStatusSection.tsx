'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge, Modal } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { UtilsCard } from '@/src/components/utils/Card';
import { UtilsTable } from '@/src/components/utils/Table';
import { getUsersService, GET_USERS_KEY } from '@/src/resources/user/services/getUsers';
import { useApproveUserLogicData, ApproveUserLogicButton } from '@/src/resources/user/logics/ApproveUser';
import { useRejectUserLogicData, RejectUserLogicButton } from '@/src/resources/user/logics/RejectUser';
import { useDeleteUserLogicData, DeleteUserLogicComponent } from '@/src/resources/user/logics/DeleteUser';
import { FormButton } from '@/src/components/form/Button';
import { UtilsIf } from '@/src/components/utils/If';
import { useAuthStore } from '@/src/resources/auth/stores/useAuthStore';
import type { IUser } from '@/src/resources/user/models/User';

const STATUS_COLORS: Record<IUser['status'], string> = {
  pending: 'yellow',
  approved: 'green',
  rejected: 'red',
};

function UserRowActions({ user, onDone }: { user: IUser; onDone: () => void }) {
  const { t } = useTranslation();
  const [deleteOpen, setDeleteOpen] = useState(false);

  // O servidor também recusa (409), mas não faz sentido oferecer ao admin um botão
  // que tranca ele mesmo fora do sistema.
  const isCurrentUser = useAuthStore(state => state.user?.id === user.id);

  const approveUserLogicData = useApproveUserLogicData({ userId: user.id, onSuccess: onDone });
  const rejectUserLogicData = useRejectUserLogicData({ userId: user.id, onSuccess: onDone });
  const deleteUserLogicData = useDeleteUserLogicData({
    userId: user.id,
    onSuccess: () => {
      setDeleteOpen(false);
      onDone();
    },
  });

  return (
    <div className="flex items-center justify-center gap-1">
      <UtilsIf condition={user.status !== 'approved'}>
        {() => <ApproveUserLogicButton logicData={approveUserLogicData} />}
      </UtilsIf>

      <UtilsIf condition={user.status !== 'rejected' && !isCurrentUser}>
        {() => <RejectUserLogicButton logicData={rejectUserLogicData} />}
      </UtilsIf>

      <UtilsIf condition={!isCurrentUser}>
        {() => (
          <FormButton
            icon="lucide:trash-2"
            tooltip={t('admin.users.actions.delete')}
            color="red"
            variant="outline"
            onClick={() => setDeleteOpen(true)}
          />
        )}
      </UtilsIf>

      <Modal
        opened={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={t('admin.users.delete.title')}
        size="md"
        centered
      >
        <DeleteUserLogicComponent
          logicData={deleteUserLogicData}
          userName={user.name}
          onCancel={() => setDeleteOpen(false)}
        />
      </Modal>
    </div>
  );
}

export function UsersStatusSection({ status }: { status: IUser['status'] }) {
  const { t } = useTranslation();

  const {
    data: usersData,
    isFetching: usersIsFetching,
    refetch: usersRefetch,
  } = useQuery({
    queryKey: [...GET_USERS_KEY, status],
    queryFn: ({ signal }) => getUsersService({ signal, query: { status } }),
  });

  const users = useMemo(() => usersData?.data ?? [], [usersData]);

  return (
    <UtilsCard>
      <UtilsTable
        rows={users}
        rowKey={({ item }) => item.id}
        loading={usersIsFetching}
        emptyText={t('admin.users.table.empty')}
        columns={{
          name: t('admin.users.table.columns.name'),
          email: t('admin.users.table.columns.email'),
          status: t('admin.users.table.columns.status'),
          actions: t('common.table.actionsColumn'),
        }}
        renderCells={{
          email: ({ item }) => (
            <span className="font-mono text-[13px]">
              {item.email}
            </span>
          ),
          status: ({ item }) => (
            <Badge
              color={STATUS_COLORS[item.status]}
              radius="xl"
            >
              {t(`admin.users.status.${item.status}`)}
            </Badge>
          ),
          actions: ({ item }) => (
            <UserRowActions
              user={item}
              onDone={() => usersRefetch()}
            />
          ),
        }}
      />
    </UtilsCard>
  );
}
