import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response } from 'express';

/**
 * Controller tests for GET /api/admin/fossils/rejected.
 *
 * The route itself is guarded by authMiddleware + requireRole(['SUPER_ADMIN'])
 * (see admin.routes.ts). These tests cover the controller's query-param
 * validation and its delegation to adminService.getRejectedFossils.
 */

const { getRejectedFossilsMock } = vi.hoisted(() => ({
  getRejectedFossilsMock: vi.fn(),
}));

vi.mock('../src/services/admin.service', () => ({
  getRejectedFossils: getRejectedFossilsMock,
}));

import { getRejectedFossils } from '../src/controllers/admin.controller';

function makeRes(): Response & { statusCode: number; body: unknown } {
  const res: any = { statusCode: 200, body: undefined };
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

function makeReq(query: Record<string, unknown>): Request {
  return { query } as unknown as Request;
}

describe('admin.controller.getRejectedFossils', () => {
  beforeEach(() => {
    getRejectedFossilsMock.mockReset();
    getRejectedFossilsMock.mockResolvedValue({
      data: [],
      total: 0,
      page: 1,
      pageSize: 10,
      totalPages: 0,
    });
  });

  it('returns 200 with paginated data on valid params', async () => {
    const res = makeRes();
    await getRejectedFossils(makeReq({ page: '2', pageSize: '5', search: 'mito' }), res);

    expect(res.statusCode).toBe(200);
    expect(getRejectedFossilsMock).toHaveBeenCalledWith({
      page: 2,
      pageSize: 5,
      search: 'mito',
      dateFrom: undefined,
      dateTo: undefined,
    });
    expect(res.body).toEqual({
      success: true,
      data: { data: [], total: 0, page: 1, pageSize: 10, totalPages: 0 },
    });
  });

  it('uses defaults page=1 pageSize=10 when params are absent', async () => {
    const res = makeRes();
    await getRejectedFossils(makeReq({}), res);
    expect(getRejectedFossilsMock).toHaveBeenCalledWith({
      page: 1,
      pageSize: 10,
      search: undefined,
      dateFrom: undefined,
      dateTo: undefined,
    });
  });

  it('returns 400 for non-integer page', async () => {
    const res = makeRes();
    await getRejectedFossils(makeReq({ page: 'abc' }), res);
    expect(res.statusCode).toBe(400);
    expect(getRejectedFossilsMock).not.toHaveBeenCalled();
  });

  it('returns 400 for page < 1', async () => {
    const res = makeRes();
    await getRejectedFossils(makeReq({ page: '0' }), res);
    expect(res.statusCode).toBe(400);
    expect(getRejectedFossilsMock).not.toHaveBeenCalled();
  });

  it('returns 400 for pageSize > 100', async () => {
    const res = makeRes();
    await getRejectedFossils(makeReq({ pageSize: '500' }), res);
    expect(res.statusCode).toBe(400);
    expect(getRejectedFossilsMock).not.toHaveBeenCalled();
  });

  it('returns 400 for an invalid date', async () => {
    const res = makeRes();
    await getRejectedFossils(makeReq({ dateFrom: 'not-a-date' }), res);
    expect(res.statusCode).toBe(400);
    expect(getRejectedFossilsMock).not.toHaveBeenCalled();
  });

  it('returns 400 when dateFrom is after dateTo', async () => {
    const res = makeRes();
    await getRejectedFossils(
      makeReq({ dateFrom: '2026-03-01', dateTo: '2026-01-01' }),
      res,
    );
    expect(res.statusCode).toBe(400);
    expect(getRejectedFossilsMock).not.toHaveBeenCalled();
  });

  it('parses valid date range and forwards Date objects', async () => {
    const res = makeRes();
    await getRejectedFossils(
      makeReq({ dateFrom: '2026-01-01', dateTo: '2026-12-31' }),
      res,
    );
    const call = getRejectedFossilsMock.mock.calls[0][0];
    expect(call.dateFrom).toBeInstanceOf(Date);
    expect(call.dateTo).toBeInstanceOf(Date);
    expect(res.statusCode).toBe(200);
  });
});
