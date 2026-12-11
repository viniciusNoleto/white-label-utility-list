import 'server-only';

import { redirect } from 'next/navigation';
import { getSessionFromCookie } from '@/libs/auth/session';
import { ArchivePanel } from '@/src/components/layout/ArchivePanel';

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const session = await getSessionFromCookie();

  if (session) redirect('/list');

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto lg:flex-row lg:overflow-hidden">
      <ArchivePanel className="shrink-0 lg:w-[52%] lg:h-full" />

      <div className="flex flex-col flex-1 min-w-0 paper-grid lg:h-full lg:overflow-y-auto">
        {children}
      </div>
    </div>
  );
}
