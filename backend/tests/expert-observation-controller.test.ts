import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Response } from 'express';

/**
 * Controller tests for the observation endpoints.
 *
 * The observation.service module is mocked so we can assert the EXACT
 * arguments handed to the service — the public contract at this layer:
 *   - createObservation receives req.userId as expertId (never body)
 *   - update/unpublish receive { userId, role } actor built from the JWT
 *   - error mapping: not-found → 404, forbidden → 403, other → 400
 */

const {
  createObservationMock,
  updateObservationMock,
  unpublishObservationMock,
} = vi.hoisted(() => ({
  createObservationMock: vi.fn(),
  updateObservationMock: vi.fn(),
  unpublishObservationMock: vi.fn(),
}));

vi.mock('../src/services/observation.service', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/services/observation.service')>();
  return {
    ...actual,
    createObservation: createObservationMock,
    updateObservation: updateObservationMock,
    unpublishObservation: unpublishObservationMock,
  };
});

import {
  createObservation,
  updateObservation,
  unpublishObservation,
} from '../src/controllers/expert.controller';
import { ObservationForbiddenError } from '../src/services/observation.service';
import type { AuthRequest } from '../src/middlewares/auth.middleware';
import { UserRole } from '@prisma/client';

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

function makeReq(overrides: Partial<AuthRequest> = {}): AuthRequest {
  return {
    userId: 'exp-1',
    userRole: UserRole.EXPERTO,
    body: {},
    params: {},
    ...overrides,
  } as AuthRequest;
}

beforeEach(() => vi.clearAllMocks());

describe('createObservation controller', () => {
  it('passes req.userId as expertId and returns 201', async () => {
    createObservationMock.mockResolvedValue({ id: 'obs-1' });
    const req = makeReq({
      params: { id: 'fos-1' },
      body: { content: 'nota', isPublic: false, expertId: 'spoofed' },
    });
    const res = makeRes();
    await createObservation(req, res);
    expect(createObservationMock).toHaveBeenCalledWith('fos-1', 'exp-1', req.body);
    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
  });

  it('maps service errors to 400/404', async () => {
    createObservationMock.mockRejectedValue(new Error('Fósil no encontrado'));
    const res1 = makeRes();
    await createObservation(makeReq({ params: { id: 'x' }, body: { content: 'a' } }), res1);
    expect(res1.statusCode).toBe(404);

    createObservationMock.mockRejectedValue(new Error('El contenido de la observación es obligatorio'));
    const res2 = makeRes();
    await createObservation(makeReq({ params: { id: 'x' }, body: {} }), res2);
    expect(res2.statusCode).toBe(400);
  });
});

describe('updateObservation controller', () => {
  it('builds the actor from the JWT (userId + role)', async () => {
    updateObservationMock.mockResolvedValue({ id: 'obs-1' });
    const req = makeReq({
      params: { id: 'obs-1' },
      userId: 'exp-9',
      userRole: UserRole.SUPER_ADMIN,
      body: { content: 'edit' },
    });
    const res = makeRes();
    await updateObservation(req, res);
    expect(updateObservationMock).toHaveBeenCalledWith('obs-1', {
      userId: 'exp-9',
      role: UserRole.SUPER_ADMIN,
    }, req.body);
    expect(res.body.success).toBe(true);
  });

  it('maps ObservationForbiddenError to 403', async () => {
    updateObservationMock.mockRejectedValue(
      new ObservationForbiddenError('No tenés permisos'),
    );
    const res = makeRes();
    await updateObservation(makeReq({ params: { id: 'obs-1' } }), res);
    expect(res.statusCode).toBe(403);
  });
});

describe('unpublishObservation controller', () => {
  it('delegates to the service and returns success', async () => {
    unpublishObservationMock.mockResolvedValue({ id: 'obs-1', isPublic: false });
    const res = makeRes();
    await unpublishObservation(makeReq({ params: { id: 'obs-1' } }), res);
    expect(unpublishObservationMock).toHaveBeenCalledWith('obs-1', {
      userId: 'exp-1',
      role: UserRole.EXPERTO,
    });
    expect(res.body.success).toBe(true);
  });
});
