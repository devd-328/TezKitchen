import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Welcome } from '../../components/welcome.tsx';
import { HOME } from '../../lib/roles.ts';
import { pageUser } from '../../server/page.ts';
import { LoginForm } from './login-form.tsx';

export const metadata: Metadata = { title: 'Log in · TezKitchen' };

export default async function LoginPage() {
  const user = await pageUser();
  if (user) redirect(HOME[user.role]);
  return (
    <Welcome>
      <LoginForm />
    </Welcome>
  );
}
