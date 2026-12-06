import { fromNodeHeaders } from 'better-auth/node';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { Auth } from '../auth';
import { errorBody } from './errors';

export interface SignedInAdmin {
  id: string;
  name: string;
  email: string;
}

/** `res.locals.admin` on routes behind requireAdmin. */
export interface AdminLocals {
  admin: SignedInAdmin;
}

/** Lets the request through only with a valid admin session cookie; otherwise 401. */
export function requireAdmin(auth: Auth): RequestHandler {
  return async (req: Request, res: Response<unknown, Partial<AdminLocals>>, next: NextFunction) => {
    try {
      const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
      if (!session) {
        res.status(401).json(errorBody('UNAUTHORIZED', 'Sign in to continue.'));
        return;
      }
      res.locals.admin = {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
      };
      next();
    } catch (error) {
      next(error);
    }
  };
}
