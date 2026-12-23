import { redirect } from 'next/navigation';
import { HOME } from '../lib/roles.ts';
import { pageUser } from '../server/page.ts';

export default async function Home() {
  const user = await pageUser();
  redirect(user ? HOME[user.role] : '/login');
}
