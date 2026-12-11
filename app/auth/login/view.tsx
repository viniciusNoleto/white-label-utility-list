'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { useLoginLogicData, LoginLogicComponent } from '@/src/resources/auth/logics/Login';
import { AuthFormShell } from '../_components/AuthFormShell';

export function LoginView() {
  const { t } = useTranslation();
  const router = useRouter();

  const loginLogicData = useLoginLogicData({
    onSuccess: () => {
      router.push('/list');
      router.refresh();
    },
  });

  return (
    <AuthFormShell
      eyebrow={t('auth.login.eyebrow')}
      title={t('auth.login.title')}
      subtitle={t('auth.login.subtitle')}
    >
      <LoginLogicComponent logicData={loginLogicData} />

      <p className="pt-6 text-sm text-center text-gray-500 border-t border-gray-200 dark:text-gray-400 dark:border-neutral-800">
        {t('auth.login.registerPrompt')}
        {' '}
        <Link
          href="/auth/register"
          className="font-semibold text-primary-600 underline-offset-4 hover:underline dark:text-primary-300"
        >
          {t('auth.login.registerLink')}
        </Link>
      </p>
    </AuthFormShell>
  );
}
