import type { Request, RequestHandler, Response } from 'express';
import type { Role } from '../generated/prisma/enums.ts';
import { Refused } from './refused.ts';
import { findUser, SESSION_COOKIE, type SessionUser } from './session.ts';

/** Refuses changes sent from another website, as a second layer behind the SameSite cookie. */
export const sameSiteOnly: RequestHandler = (req, res, next) => {
  const { origin, host } = req.headers;
  const safe = req.method === 'GET' || req.method === 'HEAD';
  if (!safe && origin && (!URL.canParse(origin) || new URL(origin).host !== host)) {
    res.status(403).json({ error: 'This request came from another website.' });
    return;
  }
  next();
};

const sessionCookie = (req: Request) =>
  req.headers.cookie?.match(new RegExp(`(?:^|; )${SESSION_COOKIE}=([^;]+)`))?.[1];

/** Put this on every route that isn't public. The route then reads the user with `currentUser`. */
export const allow =
  (...roles: Role[]): RequestHandler =>
  async (req, res, next) => {
    const user = await findUser(sessionCookie(req));
    if (!user) {
      res.status(401).json({ error: 'Log in to continue.' });
    } else if (!roles.includes(user.role)) {
      res.status(403).json({ error: 'Your role can’t do this.' });
    } else {
      res.locals.user = user;
      next();
    }
  };

/** Whoever is logged in, with or without a branch. */
export const anyUser = (res: Response) => res.locals.user as SessionUser;

export type BranchUser = SessionUser & { branchId: string };
const hasBranch = (user: SessionUser): user is BranchUser => user.branchId !== null;

/**
 * The branch always comes from here, never from the request. Head office has none and is refused, because
 * Prisma skips a filter without a value, and the answer would then hold every branch's data.
 */
export function currentUser(res: Response) {
  const user = anyUser(res);
  if (!hasBranch(user)) throw new Refused(403, 'Your role can’t do this.');
  return user;
}
