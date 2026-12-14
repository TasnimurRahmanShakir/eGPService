import { redirect } from 'next/navigation';
import { getAuthMe } from '@/lib/auth-guard';
import LoginForm from './LoginForm';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const me = await getAuthMe();

  if (me) {
    redirect('/');
  }

  return <LoginForm />;
}
