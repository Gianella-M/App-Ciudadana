import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Response } from 'express';

/**
 * WU3 controller tests — Task 3.1 (handler) and Task 3.2 (route).
 *
 * Acceptance criteria from the design (GET /api/experts/stats):
 *   - Returns { success: true, data: { pending, approved, rejected } }
 *   - Service errors propagate as 500
 *
 * The fossil.service module is mocked so we can assert on the EXACT
 * shape the controller hands back. Same pattern as
 * `expert-controller-approve-reject.test.ts`.
 */

const { getStatsMock } = vi.hoisted(() => ({
  getStatsMock: vi.fn(),
}));

vi.mock('../src/services/fossil.service', () => ({
  getStats: getStatsMock,
}));

import { getStats } from '../src/controllers/expert.controller';
import type { AuthRequest } from '../src/middlewares/auth.middleware';

/** Build a fake Express response that records status + json body. */
function makeRes(): Response & {
  statusCode: number;
  body: unknown;
  status: ReturnType<typeof vi.fn>;
  json: ReturnType<typeof vi.fn>;
} {
  const res: any = {
    statusCode: 200,
    body: undefined,
  };
  res.status = vi.fn((code: number) => {
    res.statusCode = code;
    return res;
  });
  res.json = vi.fn((payload: unknown) => {
    res.body = payload;
    return res;
  });
  return res;
}

/** Build a minimal AuthRequest — only the fields the controller touches. */
function makeReq(overrides: Partial<AuthRequest> = {}): AuthRequest {
  return {
    userId: 'exp-default',
    body: {},
    params: {},
    ...overrides,
  } as AuthRequest;
}

describe('expert.controller.getStats', () => {
  beforeEach(() => {
    getStatsMock.mockReset();
  });

  it('responds 200 with { success: true, data: stats } on success', async () => {
    getStatsMock.mockResolvedValue({ pending: 10, approved: 35, rejected: 5 });
    const req = makeReq();
    const res = makeRes();

    await getStats(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: { pending: 10, approved: 35, rejected: 5 },
    });
  });

  it('responds 200 with zero counts when the database is empty', async () => {
    getStatsMock.mockResolvedValue({ pending: 0, approved: 0, rejected: 0 });
    const req = makeReq();
    const res = makeRes();

    await getStats(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: { pending: 0, approved: 0, rejected: 0 },
    });
  });

  it('does not require any body or params (no-op auth context)', async () => {
    // Triangulation: the controller does NOT read req.body, req.params,
    // or req.userId for stats. Locking that in so future refactors don't
    // accidentally couple the stats endpoint to user state.
    getStatsMock.mockResolvedValue({ pending: 1, approved: 2, rejected: 3 });
    const req = makeReq({ userId: undefined, body: undefined, params: undefined });
    const res = makeRes();

    await getStats(req as any, res);

    expect(res.statusCode).toBe(200);
    expect(getStatsMock).toHaveBeenCalledTimes(1);
    expect(getStatsMock).toHaveBeenCalledWith();
  });

  it('responds 500 with the error message when the service throws', async () => {
    getStatsMock.mockRejectedValue(new Error('DB connection lost'));
    const req = makeReq();
    const res = makeRes();

    await getStats(req, res);

    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({
      success: false,
      message: 'DB connection lost',
    });
  });
});
