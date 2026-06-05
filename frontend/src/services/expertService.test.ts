import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * WU4 acceptance tests — expertService (task 4.4).
 *
 * Why this test file exists:
 *   The backend WU2/WU3 work renamed the request body field from
 *   `observations` to `comment` (matching the Prisma `Validation` model)
 *   and added new endpoints. The frontend service still uses
 *   `observations` in the body, so the rename must propagate here.
 *   This file locks the FE service contract to the BE contract.
 *
 * Contract (from design.md + spec):
 *   - getPendingFossils()         GET  /experts/pending               -> FossilRecord[]
 *   - getStats()                  GET  /experts/stats                 -> { pending, approved, rejected }
 *                                  (unwraps { success, data: {...} })
 *   - approveFossil(id, comment?) PUT  /experts/fossils/:id/approve   body { comment }   -> FossilRecord
 *   - rejectFossil(id, comment)   PUT  /experts/fossils/:id/reject    body { comment }   -> FossilRecord
 *   - editFossil(id, data)        PUT  /experts/fossils/:id           body { data }      -> FossilRecord
 *
 *   The body MUST use `comment`, NOT `observations` (rename locked in WU2 backend).
 */

const { apiGetMock, apiPutMock } = vi.hoisted(() => ({
  apiGetMock: vi.fn(),
  apiPutMock: vi.fn(),
}));

vi.mock('./api', () => ({
  default: {
    get: apiGetMock,
    put: apiPutMock,
  },
}));

// Import AFTER vi.mock so the service picks up the mocked api module.
import { expertService } from './expertService';

// Minimal FossilRecord shape that matches backend's response for /experts/pending.
const pendingFossil = {
  id: 'f-1',
  status: 'PENDIENTE',
  fossilType: 'MOLUSCO',
};

describe('expertService.getPendingFossils', () => {
  beforeEach(() => apiGetMock.mockReset());

  it('GETs /experts/pending and returns the response data array', async () => {
    apiGetMock.mockResolvedValue({ data: [pendingFossil] });

    const result = await expertService.getPendingFossils();

    expect(apiGetMock).toHaveBeenCalledTimes(1);
    expect(apiGetMock).toHaveBeenCalledWith('/experts/pending');
    expect(result).toEqual([pendingFossil]);
  });

  it('returns an empty array when no pending fossils exist', async () => {
    apiGetMock.mockResolvedValue({ data: [] });

    const result = await expertService.getPendingFossils();

    expect(result).toEqual([]);
  });
});

describe('expertService.getStats', () => {
  beforeEach(() => apiGetMock.mockReset());

  it('GETs /experts/stats and unwraps { success, data: { pending, approved, rejected } } to { pending, approved, rejected }', async () => {
    apiGetMock.mockResolvedValue({
      data: { success: true, data: { pending: 10, approved: 35, rejected: 5 } },
    });

    const result = await expertService.getStats();

    expect(apiGetMock).toHaveBeenCalledTimes(1);
    expect(apiGetMock).toHaveBeenCalledWith('/experts/stats');
    // The service MUST return the inner counts object, not the full envelope.
    // If it returned the envelope, the dashboard's stat cards would render
    // "[object Object]" instead of numbers.
    expect(result).toEqual({ pending: 10, approved: 35, rejected: 5 });
  });

  it('returns zero counts when the backend reports zero', async () => {
    apiGetMock.mockResolvedValue({
      data: { success: true, data: { pending: 0, approved: 0, rejected: 0 } },
    });

    const result = await expertService.getStats();

    expect(result).toEqual({ pending: 0, approved: 0, rejected: 0 });
  });
});

describe('expertService.approveFossil', () => {
  beforeEach(() => apiPutMock.mockReset());

  it('PUTs /experts/fossils/:id/approve with body { comment } (NOT { observations })', async () => {
    const approved = { id: 'f-1', status: 'APROBADO' };
    apiPutMock.mockResolvedValue({ data: approved });

    const result = await expertService.approveFossil('f-1', 'Valid specimen');

    expect(apiPutMock).toHaveBeenCalledTimes(1);
    expect(apiPutMock).toHaveBeenCalledWith(
      '/experts/fossils/f-1/approve',
      { comment: 'Valid specimen' },
    );
    // Regression guard: the old `observations` key MUST NOT appear in the body.
    const body = apiPutMock.mock.calls[0]![1] as Record<string, unknown>;
    expect(body).not.toHaveProperty('observations');
    expect(result).toEqual(approved);
  });

  it('still sends body { comment: undefined } when no comment is provided (omitted from JSON payload)', async () => {
    const approved = { id: 'f-1', status: 'APROBADO' };
    apiPutMock.mockResolvedValue({ data: approved });

    const result = await expertService.approveFossil('f-1');

    const body = apiPutMock.mock.calls[0]![1] as Record<string, unknown>;
    // The shape is the same — { comment: undefined } — so consumers see a
    // consistent object, even though JSON.stringify drops undefined.
    expect(body).toHaveProperty('comment');
    expect(body).not.toHaveProperty('observations');
    expect(result).toEqual(approved);
  });
});

describe('expertService.rejectFossil', () => {
  beforeEach(() => apiPutMock.mockReset());

  it('PUTs /experts/fossils/:id/reject with body { comment } (NOT { observations })', async () => {
    const rejected = { id: 'f-1', status: 'RECHAZADO' };
    apiPutMock.mockResolvedValue({ data: rejected });

    const result = await expertService.rejectFossil('f-1', 'Insufficient evidence');

    expect(apiPutMock).toHaveBeenCalledTimes(1);
    expect(apiPutMock).toHaveBeenCalledWith(
      '/experts/fossils/f-1/reject',
      { comment: 'Insufficient evidence' },
    );
    const body = apiPutMock.mock.calls[0]![1] as Record<string, unknown>;
    expect(body).not.toHaveProperty('observations');
    expect(result).toEqual(rejected);
  });
});

describe('expertService.editFossil', () => {
  beforeEach(() => apiPutMock.mockReset());

  it('PUTs /experts/fossils/:id with the editable data payload', async () => {
    const updated = { id: 'f-1', fossilType: 'VERTEBRADO' };
    apiPutMock.mockResolvedValue({ data: updated });

    const data = {
      fossilType: 'VERTEBRADO' as const,
      latitude: -27.5,
      longitude: -58.8,
    };
    const result = await expertService.editFossil('f-1', data);

    expect(apiPutMock).toHaveBeenCalledTimes(1);
    expect(apiPutMock).toHaveBeenCalledWith('/experts/fossils/f-1', data);
    expect(result).toEqual(updated);
  });
});
