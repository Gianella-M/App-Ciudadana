import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../src/config';
import { UserRole } from '@prisma/client';

/**
 * authMiddleware / optionalAuthMiddleware tests — JWT revalidation.
 *
 * The middleware must NEVER trust the role embedded in the JWT: it has
 * to reload the user from PostgreSQL on every request so that admin
 * role changes and deactivations take effect immediately.
 *
 * The prisma client is mocked; JWT signing uses the real jsonwebtoken
 * lib with the same secret the app uses, so signature/expiry behavior
 * is exercised for real.
 */

const { findUniqueMock } = vi.hoisted(() => ({
  findUniqueMock: vi.fn(),
}));

vi.mock('../src/config/database', () => ({
  default: {
    user: { findUnique: findUniqueMock },
  },
}));

import {
  authMiddleware,
  optionalAuthMiddleware,
} from '../src/middlewares/auth.middleware';
import type { AuthRequest } from '../src/middlewares/auth.middleware';

function makeRes() {
  const res: any = { statusCode: 200, body: undefined };
  res.status = vi.fn((code: number) => {
    res.statusCode = code;
    return res;
  });
  res.json = vi.fn((payload: unknown) => {
    res.body = payload;
    return res;
  });
  return res as Response & { statusCode: number; body: any };
}

function makeReq(token?: string): AuthRequest {
  return {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  } as AuthRequest;
}

const sign = (
  payload: Record<string, unknown>,
  expiresIn: string | number = '1h',
) => jwt.sign(payload, config.jwtSecret, { expiresIn: expiresIn as any });

const activeExpert = {
  id: 'u-1',
  email: 'exp@test.com',
  role: UserRole.EXPERTO,
  isActive: true,
};

const expertToken = () =>
  sign({ userId: 'u-1', email: 'exp@test.com', role: 'EXPERTO' });

beforeEach(() => {
  vi.clearAllMocks();
  findUniqueMock.mockResolvedValue({ ...activeExpert });
});

// =====================================================================
// authMiddleware
// =====================================================================

describe('authMiddleware', () => {
  it('allows a valid token for an active user and loads identity from DB', async () => {
    const req = makeReq(expertToken());
    const res = makeRes();
    const next = vi.fn();
    await authMiddleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.userId).toBe('u-1');
    expect(req.userRole).toBe(UserRole.EXPERTO);
    expect(req.user?.email).toBe('exp@test.com');
    expect(findUniqueMock).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'u-1' } }),
    );
  });

  it('rejects with 401 when the user is deactivated', async () => {
    findUniqueMock.mockResolvedValue({ ...activeExpert, isActive: false });
    const res = makeRes();
    const next = vi.fn();
    await authMiddleware(makeReq(expertToken()), res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(401);
    expect(res.body.message).toMatch(/desactivada/i);
  });

  it('rejects with 401 when the user no longer exists', async () => {
    findUniqueMock.mockResolvedValue(null);
    const res = makeRes();
    const next = vi.fn();
    await authMiddleware(makeReq(expertToken()), res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(401);
  });

  it('uses the CURRENT database role, not the role embedded in the JWT', async () => {
    // Token says EXPERTO; DB says OPERADOR (admin downgraded the user).
    findUniqueMock.mockResolvedValue({
      ...activeExpert,
      role: UserRole.OPERADOR,
    });
    const req = makeReq(expertToken());
    const res = makeRes();
    const next = vi.fn();
    await authMiddleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.userRole).toBe(UserRole.OPERADOR);
    expect(req.user?.role).toBe(UserRole.OPERADOR);
  });

  it('applies a role change on the very next request with the same token', async () => {
    const req1 = makeReq(expertToken());
    const res1 = makeRes();
    await authMiddleware(req1, res1, vi.fn());
    expect(req1.userRole).toBe(UserRole.EXPERTO);

    // Admin changes role to OPERADOR; same JWT is reused.
    findUniqueMock.mockResolvedValue({
      ...activeExpert,
      role: UserRole.OPERADOR,
    });
    const req2 = makeReq(expertToken());
    const res2 = makeRes();
    await authMiddleware(req2, res2, vi.fn());
    expect(req2.userRole).toBe(UserRole.OPERADOR);
  });

  it('rejects with 401 when the account is deactivated after the token was issued', async () => {
    const token = expertToken();
    // First request works.
    await authMiddleware(makeReq(token), makeRes(), vi.fn());
    // Admin deactivates; same token must now fail.
    findUniqueMock.mockResolvedValue({ ...activeExpert, isActive: false });
    const res = makeRes();
    const next = vi.fn();
    await authMiddleware(makeReq(token), res, next);
    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(401);
  });

  it('rejects with 401 for an expired token without hitting the database', async () => {
    const expired = sign(
      { userId: 'u-1', email: 'exp@test.com', role: 'EXPERTO' },
      -60,
    );
    const res = makeRes();
    const next = vi.fn();
    await authMiddleware(makeReq(expired), res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(401);
    expect(res.body.message).toMatch(/expirado/i);
    expect(findUniqueMock).not.toHaveBeenCalled();
  });

  it('rejects with 401 for a malformed token', async () => {
    const res = makeRes();
    const next = vi.fn();
    await authMiddleware(makeReq('not-a-jwt'), res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(401);
    expect(findUniqueMock).not.toHaveBeenCalled();
  });

  it('rejects with 401 when no token is provided', async () => {
    const res = makeRes();
    const next = vi.fn();
    await authMiddleware(makeReq(), res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(401);
    expect(findUniqueMock).not.toHaveBeenCalled();
  });

  it('fails closed with 503 when PostgreSQL is unreachable — never falls back to the JWT role', async () => {
    findUniqueMock.mockRejectedValue(new Error('connection refused'));
    const req = makeReq(expertToken());
    const res = makeRes();
    const next = vi.fn();
    await authMiddleware(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(503);
    expect(req.userRole).toBeUndefined();
    expect(req.userId).toBeUndefined();
  });
});

// =====================================================================
// optionalAuthMiddleware
// =====================================================================

describe('optionalAuthMiddleware', () => {
  it('continues as anonymous when no token is provided', async () => {
    const req = makeReq();
    const res = makeRes();
    const next = vi.fn();
    await optionalAuthMiddleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.statusCode).toBe(200);
    expect(req.userId).toBeUndefined();
    expect(req.userRole).toBeUndefined();
  });

  it('loads current identity for a valid token of an active user', async () => {
    const req = makeReq(expertToken());
    const res = makeRes();
    const next = vi.fn();
    await optionalAuthMiddleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.userId).toBe('u-1');
    expect(req.userRole).toBe(UserRole.EXPERTO);
  });

  it('does NOT grant identity when the user is deactivated', async () => {
    findUniqueMock.mockResolvedValue({ ...activeExpert, isActive: false });
    const req = makeReq(expertToken());
    const next = vi.fn();
    await optionalAuthMiddleware(req, makeRes(), next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.userId).toBeUndefined();
    expect(req.userRole).toBeUndefined();
  });

  it('does NOT grant identity when the user no longer exists', async () => {
    findUniqueMock.mockResolvedValue(null);
    const req = makeReq(expertToken());
    const next = vi.fn();
    await optionalAuthMiddleware(req, makeRes(), next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.userId).toBeUndefined();
  });

  it('uses the current DB role, not the stale JWT role', async () => {
    findUniqueMock.mockResolvedValue({
      ...activeExpert,
      role: UserRole.CIUDADANO,
    });
    const req = makeReq(expertToken()); // JWT still says EXPERTO
    const next = vi.fn();
    await optionalAuthMiddleware(req, makeRes(), next);

    expect(req.userRole).toBe(UserRole.CIUDADANO);
  });

  it('treats invalid and expired tokens as anonymous', async () => {
    const expired = sign(
      { userId: 'u-1', email: 'exp@test.com', role: 'EXPERTO' },
      -60,
    );
    for (const token of ['garbage', expired]) {
      const req = makeReq(token);
      const next = vi.fn();
      await optionalAuthMiddleware(req, makeRes(), next);
      expect(next).toHaveBeenCalledTimes(1);
      expect(req.userId).toBeUndefined();
      expect(req.userRole).toBeUndefined();
    }
    expect(findUniqueMock).not.toHaveBeenCalled();
  });

  it('does NOT grant authenticated identity when PostgreSQL fails', async () => {
    findUniqueMock.mockRejectedValue(new Error('db down'));
    const req = makeReq(expertToken());
    const next = vi.fn();
    await optionalAuthMiddleware(req, makeRes(), next);

    // Request continues (public endpoint) but WITHOUT identity —
    // the caller can only see public data.
    expect(next).toHaveBeenCalledTimes(1);
    expect(req.userId).toBeUndefined();
    expect(req.userRole).toBeUndefined();
  });
});

// =====================================================================
// Integration: role change + deactivation with the same JWT
// =====================================================================

describe('integration — admin changes role then deactivates', () => {
  it('same JWT: EXPERTO → OPERADOR → deactivated', async () => {
    const token = expertToken();

    // 1. Login as EXPERTO, token issued.
    findUniqueMock.mockResolvedValue({ ...activeExpert });
    const req1 = makeReq(token);
    await authMiddleware(req1, makeRes(), vi.fn());
    expect(req1.userRole).toBe(UserRole.EXPERTO);

    // 2. SUPER_ADMIN changes role to OPERADOR.
    findUniqueMock.mockResolvedValue({
      ...activeExpert,
      role: UserRole.OPERADOR,
    });
    const req2 = makeReq(token);
    await authMiddleware(req2, makeRes(), vi.fn());
    expect(req2.userRole).toBe(UserRole.OPERADOR); // new role applies immediately

    // 3. SUPER_ADMIN deactivates the account.
    findUniqueMock.mockResolvedValue({
      ...activeExpert,
      role: UserRole.OPERADOR,
      isActive: false,
    });
    const res3 = makeRes();
    const next3 = vi.fn();
    await authMiddleware(makeReq(token), res3, next3);
    expect(next3).not.toHaveBeenCalled();
    expect(res3.statusCode).toBe(401);
  });
});
