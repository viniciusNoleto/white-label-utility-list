import 'server-only';

import { redirect } from 'next/navigation';
import { getSessionFromCookie } from '@/libs/auth/session';
import { HomeView } from './view';

export default async function HomePage() {
  const session = await getSessionFromCookie();

  if (session) redirect('/list');

  return <HomeView />;
}
