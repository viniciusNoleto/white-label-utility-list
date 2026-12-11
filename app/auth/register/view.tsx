'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Icon } from '@iconify/react';
import { useTranslation } from 'react-i18next';
import { UtilsIf } from '@/src/components/utils/If';
import { useRegisterLogicData, RegisterLogicComponent } from '@/src/resources/auth/logics/Register';
import { AuthFormShell } from '../_components/AuthFormShell';

export function RegisterView() {
  const { t } = useTranslation();
  const [submitted, setSubmitted] = useState(false);

  const registerLogicData = useRegisterLogicData({
    onSuccess: () => setSubmitted(true),
  });

  return (
    <UtilsIf
      cases={[
        {
          condition: submitted,
          content: () => (
            <AuthFormShell>
              <div className="flex flex-col items-center gap-4 py-4 text-center">
                <span className="flex items-center justify-center w-14 h-14 rounded-full border-2 border-secondary-500 text-secondary-600 dark:text-secondary-300">
                  <Icon
                    icon="lucide:file-check-2"
                    className="w-6 h-6"
                  />
                </span>

                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-secondary-700 dark:text-secondary-300">
                  {t('auth.register.eyebrow')}
                </span>

                <h1 className="font-serif text-2xl font-semibold text-gray-900 dark:text-gray-50">
                  {t('auth.register.successTitle')}
                </h1>

                <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-400">
                  {t('auth.register.successDescription')}
                </p>

                <Link
                  href="/auth/login"
                  className="text-sm font-semibold text-primary-600 underline-offset-4 hover:underline dark:text-primary-300"
                >
                  {t('auth.register.backToLogin')}
                </Link>
              </div>
            </AuthFormShell>
          ),
        },
        {
          content: () => (
            <AuthFormShell
              eyebrow={t('auth.register.eyebrow')}
              title={t('auth.register.title')}
              subtitle={t('auth.register.subtitle')}
            >
              <RegisterLogicComponent logicData={registerLogicData} />

              <p className="pt-6 text-sm text-center text-gray-500 border-t border-gray-200 dark:text-gray-400 dark:border-neutral-800">
                {t('auth.register.loginPrompt')}
                {' '}
                <Link
                  href="/auth/login"
                  className="font-semibold text-primary-600 underline-offset-4 hover:underline dark:text-primary-300"
                >
                  {t('auth.register.loginLink')}
                </Link>
              </p>
            </AuthFormShell>
          ),
        },
      ]}
    />
  );
}
