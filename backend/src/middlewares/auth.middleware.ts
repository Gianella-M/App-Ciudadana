import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { UserRole } from '@prisma/client';
import prisma from '../config/database';

export interface AuthRequest extends Request {
  userId?: string;
  userRole?: UserRole;
  /** Current identity loaded from PostgreSQL — never from the JWT. */
  user?: { id: string; email: string; role: UserRole };
}

interface TokenPayload {
  userId?: string;
  email?: string;
  role?: UserRole;
}

const extractToken = (req: Request): string | undefined =>
  req.headers.authorization?.replace('Bearer ', '');

const AUTH_ERRORS = {
  noToken: 'Token no proporcionado',
  invalidToken: 'Token inválido',
  expiredToken: 'Token expirado',
  userNotFound: 'Usuario no encontrado',
  userInactive: 'Tu cuenta se encuentra desactivada',
  authUnavailable: 'Servicio de autenticación no disponible',
} as const;

/**
 * Load the CURRENT identity from PostgreSQL.
 *
 * The JWT only proves who the user was at login time. Authorization
 * decisions must use the role stored in the database so that admin
 * role changes and deactivations take effect on the very next request.
 *
 * Returns null when the user does not exist or is inactive.
 * Throws when the database is unreachable — callers MUST treat that as
 * a denial (fail closed), never fall back to the JWT role.
 */
const loadCurrentUser = async (userId: string) => {
  return prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, role: true, isActive: true },
  });
};

/**
 * Resolve the bearer token to the current DB identity.
 *
 * Result union:
 *   - { ok: true, user }         → authenticated, role is current
 *   - { ok: false, status, message } → rejection already decided
 *   - { ok: false, dbError: true }  → infrastructure failure
 */
type AuthResolution =
  | { ok: true; user: { id: string; email: string; role: UserRole } }
  | { ok: false; status: number; message: string }
  | { ok: false; dbError: true };

const resolveIdentity = async (token: string | undefined): Promise<AuthResolution> => {
  if (!token) {
    return { ok: false, status: 401, message: AUTH_ERRORS.noToken };
  }

  let decoded: TokenPayload;
  try {
    decoded = jwt.verify(token, config.jwtSecret) as TokenPayload;
  } catch (error: any) {
    const expired = error?.name === 'TokenExpiredError';
    return {
      ok: false,
      status: 401,
      message: expired ? AUTH_ERRORS.expiredToken : AUTH_ERRORS.invalidToken,
    };
  }

  if (!decoded.userId) {
    return { ok: false, status: 401, message: AUTH_ERRORS.invalidToken };
  }

  let user;
  try {
    user = await loadCurrentUser(decoded.userId);
  } catch {
    // Fail closed: a database outage must NOT let the request continue
    // with the (possibly stale) role embedded in the JWT.
    return { ok: false, dbError: true };
  }

  if (!user) {
    return { ok: false, status: 401, message: AUTH_ERRORS.userNotFound };
  }
  if (!user.isActive) {
    return { ok: false, status: 401, message: AUTH_ERRORS.userInactive };
  }

  return {
    ok: true,
    user: { id: user.id, email: user.email, role: user.role },
  };
};

export const authMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  const token = extractToken(req);
  const resolution = await resolveIdentity(token);

  if (!resolution.ok) {
    if ('dbError' in resolution) {
      // 503, not 401: this is an infrastructure failure, not a credential
      // problem — and definitely not "account deactivated".
      return res
        .status(503)
        .json({ success: false, message: AUTH_ERRORS.authUnavailable });
    }
    return res
      .status(resolution.status)
      .json({ success: false, message: resolution.message });
  }

  req.userId = resolution.user.id;
  req.userRole = resolution.user.role;
  req.user = resolution.user;
  next();
};

/**
 * Optional auth: populates req.userId / req.userRole / req.user when a
 * valid token belongs to an ACTIVE user, but NEVER rejects the request.
 *
 * Used on public endpoints that vary their response based on the
 * caller's role (e.g. hiding RECHAZADO fossils and private expert
 * observations from anonymous/citizen users).
 *
 * Any failure — missing/invalid/expired token, unknown or deactivated
 * user, or a database error — results in anonymous access. This is
 * fail-safe: an unreachable database can only REDUCE what the caller
 * sees (public data), never grant staff privileges.
 */
export const optionalAuthMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  const token = extractToken(req);
  if (!token) {
    next();
    return;
  }

  const resolution = await resolveIdentity(token);
  if (resolution.ok) {
    req.userId = resolution.user.id;
    req.userRole = resolution.user.role;
    req.user = resolution.user;
  }
  // On any failure the request continues as anonymous — the endpoint
  // decides what public data to expose.
  next();
};

export const requireRole = (roles: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.userRole || !roles.includes(req.userRole)) {
      return res.status(403).json({ success: false, message: 'Permisos insuficientes' });
    }
    next();
  };
};
