import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { Role } from '../generated/prisma/enums.ts';
import { HOME } from '../lib/roles.ts';
import { findUser, SESSION_COOKIE } from './session.ts';

export const pageUser = async () => findUser((await cookies()).get(SESSION_COOKIE)?.value);

/** Sends people to the login page, or to their own screen if this one isn't for them. */
export async function requireRole(...roles: Role[]) {
  const user = await pageUser();
  if (!user) redirect('/login');
  if (!roles.includes(user.role)) redirect(HOME[user.role]);
  return user;
}

/** The same, for the screens of one branch. */
export async function requireBranchRole(...roles: Role[]) {
  const user = await requireRole(...roles);
  const { branchId, branch } = user;
  if (branchId === null || branch === null) redirect(HOME[user.role]);
  return { ...user, branchId, branch };
}
