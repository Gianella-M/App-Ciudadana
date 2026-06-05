import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Response } from 'express';

/**
 * WU2 controller tests — Task 2.3.
 *
 * Acceptance criteria from the design:
 *   - Controller uses AuthRequest type (req.userId is available)
 *   - Controller passes req.userId as expertId to the service
 *   - Controller reads `comment` from req.body (NOT `observations`)
 *   - reject returns 400 when comment is missing or empty
 *   - approve/reject errors propagate as 400 (or 404 for NotFound)
 *
 * The fossil.service module is mocked so we can assert on the EXACT
 * arguments the controller hands to the service — that's the public
 * contract we own at this layer.
 */

const { approveFossilMock, rejectFossilMock } = vi.hoisted(() => ({
  approveFossilMock: vi.fn(),
  rejectFossilMock: vi.fn(),
}));

vi.mock('../src/services/fossil.service', () => ({
  approveFossil: approveFossilMock,
  rejectFossil: rejectFossilMock,
}));

import { approveFossil, rejectFossil } from '../src/controllers/expert.controller';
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

describe('expert.controller.approveFossil', () => {
  beforeEach(() => {
    approveFossilMock.mockReset();
    rejectFossilMock.mockReset();
    approveFossilMock.mockResolvedValue({ id: 'fos-1', status: 'APROBADO' });
  });

  it('passes req.userId as expertId to the service', async () => {
    const req = makeReq({
      userId: 'exp-42',
      params: { id: 'fos-1' } as any,
      body: { comment: 'ok' },
    });
    const res = makeRes();

    await approveFossil(req, res);

    expect(approveFossilMock).toHaveBeenCalledTimes(1);
    const [fossilId, expertId, comment] = approveFossilMock.mock.calls[0];
    expect(fossilId).toBe('fos-1');
    expect(expertId).toBe('exp-42');
    expect(comment).toBe('ok');
  });

  it('reads `comment` from req.body (not `observations`)', async () => {
    const req = makeReq({
      userId: 'exp-42',
      params: { id: 'fos-1' } as any,
      body: { comment: 'good specimen', observations: 'WRONG FIELD' },
    });
    const res = makeRes();

    await approveFossil(req, res);

    const comment = approveFossilMock.mock.calls[0][2];
    expect(comment).toBe('good specimen');
  });

  it('passes undefined for comment when body has no comment', async () => {
    const req = makeReq({
      userId: 'exp-42',
      params: { id: 'fos-1' } as any,
      body: {},
    });
    const res = makeRes();

    await approveFossil(req, res);

    const comment = approveFossilMock.mock.calls[0][2];
    expect(comment).toBeUndefined();
  });

  it('responds 200 with { success: true, data: fossil } on success', async () => {
    const req = makeReq({
      userId: 'exp-42',
      params: { id: 'fos-1' } as any,
      body: { comment: 'ok' },
    });
    const res = makeRes();

    await approveFossil(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: { id: 'fos-1', status: 'APROBADO' },
    });
  });

  it('responds 404 when the service throws a NotFound error', async () => {
    approveFossilMock.mockRejectedValue(new Error('Fósil no encontrado'));
    const req = makeReq({
      userId: 'exp-42',
      params: { id: 'missing' } as any,
      body: { comment: 'ok' },
    });
    const res = makeRes();

    await approveFossil(req, res);

    expect(res.statusCode).toBe(404);
    expect(res.body).toEqual({
      success: false,
      message: 'Fósil no encontrado',
    });
  });

  it('responds 400 with error message for non-NotFound service errors', async () => {
    approveFossilMock.mockRejectedValue(new Error('DB connection failed'));
    const req = makeReq({
      userId: 'exp-42',
      params: { id: 'fos-1' } as any,
      body: { comment: 'ok' },
    });
    const res = makeRes();

    await approveFossil(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({
      success: false,
      message: 'DB connection failed',
    });
  });
});

describe('expert.controller.rejectFossil', () => {
  beforeEach(() => {
    approveFossilMock.mockReset();
    rejectFossilMock.mockReset();
    rejectFossilMock.mockResolvedValue({ id: 'fos-1', status: 'RECHAZADO' });
  });

  it('passes req.userId as expertId and req.body.comment to the service', async () => {
    const req = makeReq({
      userId: 'exp-99',
      params: { id: 'fos-1' } as any,
      body: { comment: 'insufficient evidence' },
    });
    const res = makeRes();

    await rejectFossil(req, res);

    expect(rejectFossilMock).toHaveBeenCalledTimes(1);
    const [fossilId, expertId, comment] = rejectFossilMock.mock.calls[0];
    expect(fossilId).toBe('fos-1');
    expect(expertId).toBe('exp-99');
    expect(comment).toBe('insufficient evidence');
  });

  it('reads `comment` from req.body (not `observations`)', async () => {
    const req = makeReq({
      userId: 'exp-99',
      params: { id: 'fos-1' } as any,
      body: { comment: 'real reason', observations: 'WRONG' },
    });
    const res = makeRes();

    await rejectFossil(req, res);

    const comment = rejectFossilMock.mock.calls[0][2];
    expect(comment).toBe('real reason');
  });

  it('responds 400 with "comentario" message when comment is missing', async () => {
    const req = makeReq({
      userId: 'exp-99',
      params: { id: 'fos-1' } as any,
      body: {},
    });
    const res = makeRes();

    await rejectFossil(req, res);

    expect(res.statusCode).toBe(400);
    expect((res.body as { success: boolean }).success).toBe(false);
    expect((res.body as { message: string }).message).toMatch(/comentario/i);
    expect(rejectFossilMock).not.toHaveBeenCalled();
  });

  it('responds 400 with "comentario" message when comment is an empty string', async () => {
    const req = makeReq({
      userId: 'exp-99',
      params: { id: 'fos-1' } as any,
      body: { comment: '' },
    });
    const res = makeRes();

    await rejectFossil(req, res);

    expect(res.statusCode).toBe(400);
    expect((res.body as { message: string }).message).toMatch(/comentario/i);
    expect(rejectFossilMock).not.toHaveBeenCalled();
  });

  it('responds 400 with "comentario" message when comment is whitespace-only', async () => {
    const req = makeReq({
      userId: 'exp-99',
      params: { id: 'fos-1' } as any,
      body: { comment: '   ' },
    });
    const res = makeRes();

    await rejectFossil(req, res);

    expect(res.statusCode).toBe(400);
    expect((res.body as { message: string }).message).toMatch(/comentario/i);
    expect(rejectFossilMock).not.toHaveBeenCalled();
  });

  it('responds 200 with { success: true, data: fossil } on success', async () => {
    const req = makeReq({
      userId: 'exp-99',
      params: { id: 'fos-1' } as any,
      body: { comment: 'no good' },
    });
    const res = makeRes();

    await rejectFossil(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: { id: 'fos-1', status: 'RECHAZADO' },
    });
  });

  it('responds 404 when the service throws a NotFound error', async () => {
    rejectFossilMock.mockRejectedValue(new Error('Record to update not found'));
    const req = makeReq({
      userId: 'exp-99',
      params: { id: 'missing' } as any,
      body: { comment: 'reason' },
    });
    const res = makeRes();

    await rejectFossil(req, res);

    expect(res.statusCode).toBe(404);
    expect(res.body).toEqual({
      success: false,
      message: 'Record to update not found',
    });
  });

  it('responds 400 with error message for non-NotFound service errors', async () => {
    rejectFossilMock.mockRejectedValue(new Error('DB down'));
    const req = makeReq({
      userId: 'exp-99',
      params: { id: 'fos-1' } as any,
      body: { comment: 'reason' },
    });
    const res = makeRes();

    await rejectFossil(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({
      success: false,
      message: 'DB down',
    });
  });
});
