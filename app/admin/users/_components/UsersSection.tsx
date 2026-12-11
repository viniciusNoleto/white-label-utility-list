'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge, Modal } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { UtilsCard } from '@/src/components/utils/Card';
import { UtilsIf } from '@/src/components/utils/If';
import { UtilsTable } from '@/src/components/utils/Table';
import { FormButton } from '@/src/components/form/Button';
import { formatDate } from '@/src/utils/format';
import { getUsersService, GET_USERS_KEY } from '@/src/resources/user/services/getUsers';
import { useDeleteUserLogicData, DeleteUserLogicComponent } from '@/src/resources/user/logics/DeleteUser';
import { EUserRole } from '@/src/resources/user/enums/UserRole';
import { EUserStatus } from '@/src/resources/user/enums/UserStatus';
import type { IUser } from '@/src/resources/user/models/User';

export function UsersSection({ currentUserId }: { currentUserId: number }) {
  const { t, i18n } = useTranslation();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingUser, setDeletingUser] = useState<IUser | null>(null);

  const {
    data: usersData,
    isFetching: usersIsFetching,
    refetch: usersRefetch,
  } = useQuery({
    queryKey: GET_USERS_KEY(EUserStatus.APPROVED),
    queryFn: ({ signal }) => getUsersService({ signal, query: { status: EUserStatus.APPROVED } }),
    refetchOnMount: false,
  });

  const users = useMemo(() => usersData?.data ?? [], [usersData]);

  const deleteUserLogicData = useDeleteUserLogicData({
    userId: deletingUser?.id ?? 0,
    onSuccess: () => {
      setDeleteOpen(false);
      usersRefetch();
    },
  });

  function openDelete(user: IUser) {
    setDeletingUser(user);
    setDeleteOpen(true);
  }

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
          role: t('admin.users.table.columns.role'),
          created_at: t('admin.users.table.columns.createdAt'),
          actions: t('common.table.actionsColumn'),
        }}
        renderCells={{
          name: ({ item }) => (
            <span className="font-medium">
              {item.name}

              <UtilsIf condition={item.id === currentUserId}>
                {() => (
                  <span className="ml-2 text-xs font-normal text-gray-400">
                    {`(${t('admin.users.you')})`}
                  </span>
                )}
              </UtilsIf>
            </span>
          ),
          email: ({ item }) => (
            <span className="font-mono text-[13px]">
              {item.email}
            </span>
          ),
          role: ({ item }) => (
            <Badge
              color={item.role === EUserRole.ADMIN ? 'primary' : 'gray'}
              variant="light"
              radius="xl"
            >
              {t(`admin.users.roles.${item.role}`)}
            </Badge>
          ),
          created_at: ({ item }) => (
            <span className="text-gray-500 dark:text-gray-400">
              {formatDate(item.created_at, i18n.language)}
            </span>
          ),
          actions: ({ item }) => (
            <div className="flex items-center justify-center gap-1">
              <UtilsIf condition={item.id !== currentUserId}>
                {() => (
                  <FormButton
                    icon="lucide:trash-2"
                    tooltip={t('admin.users.actions.delete')}
                    color="red"
                    variant="outline"
                    onClick={() => openDelete(item)}
                  />
                )}
              </UtilsIf>
            </div>
          ),
        }}
      />

      <Modal
        opened={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={t('admin.users.delete.title')}
        size="md"
        centered
      >
        <UtilsIf condition={!!deletingUser}>
          {() => (
            <DeleteUserLogicComponent
              logicData={deleteUserLogicData}
              userName={deletingUser!.name}
              onCancel={() => setDeleteOpen(false)}
            />
          )}
        </UtilsIf>
      </Modal>
    </UtilsCard>
  );
}
