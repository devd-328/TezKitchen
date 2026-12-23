import type { Request, RequestHandler, Response } from 'express';
import type { Role } from '../generated/prisma/enums.ts';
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

/** The branch always comes from here, never from the request. */
export const currentUser = (res: Response) => res.locals.user as SessionUser;
