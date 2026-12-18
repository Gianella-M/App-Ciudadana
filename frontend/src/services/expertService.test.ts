import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * WU4 acceptance tests — expertService (task 4.4) + WU5 additions (task 5.2).
 *
 * Why this test file exists:
 *   The backend WU2/WU3 work renamed the request body field from
 *   `observations` to `comment` (matching the Prisma `Validation` model)
 *   and added new endpoints. The frontend service still uses
 *   `observations` in the body, so the rename must propagate here.
 *   This file locks the FE service contract to the BE contract.
 *
 * WU5 adds `getFossilById(id)` so the dedicated edit page can fetch a
 * single pending fossil and pre-fill the form.
 *
 * Contract (from design.md + spec):
 *   - getPendingFossils()         GET  /experts/pending               -> FossilRecord[]
 *   - getStats()                  GET  /experts/stats                 -> { pending, approved, rejected }
 *                                  (unwraps { success, data: {...} })
 *   - getFossilById(id)           GET  /experts/fossils/:id           -> FossilRecord
 *                                  (unwraps { success, data: FossilRecord })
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
  fossilTypeId: 'fossil-type-1',
};

describe('expertService.getPendingFossils', () => {
  beforeEach(() => apiGetMock.mockReset());

  it('GETs /experts/pending and returns the response data array', async () => {
    apiGetMock.mockResolvedValue({ data: { success: true, data: [pendingFossil] } });

    const result = await expertService.getPendingFossils();

    expect(apiGetMock).toHaveBeenCalledTimes(1);
    expect(apiGetMock).toHaveBeenCalledWith('/experts/pending');
    expect(result).toEqual([pendingFossil]);
  });

  it('returns an empty array when no pending fossils exist', async () => {
    apiGetMock.mockResolvedValue({ data: { success: true, data: [] } });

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
    apiPutMock.mockResolvedValue({ data: { success: true, data: approved } });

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
    apiPutMock.mockResolvedValue({ data: { success: true, data: approved } });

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
    apiPutMock.mockResolvedValue({ data: { success: true, data: rejected } });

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
    const updated = { id: 'f-1', fossilTypeId: 'fossil-type-2' };
    apiPutMock.mockResolvedValue({ data: { success: true, data: updated } });

    const data = {
      fossilTypeId: 'fossil-type-2',
      latitude: -27.5,
      longitude: -58.8,
    };
    const result = await expertService.editFossil('f-1', data);

    expect(apiPutMock).toHaveBeenCalledTimes(1);
    expect(apiPutMock).toHaveBeenCalledWith('/experts/fossils/f-1', data);
    expect(result).toEqual(updated);
  });
});

// =====================================================================
// WU5 — getFossilById (task 5.2)
//
// The dedicated edit page needs to fetch a single fossil to pre-fill the
// form. The expert-scoped endpoint mirrors the public GET /fossils/:id
// shape: { success, data: FossilRecord }. The service MUST unwrap the
// envelope so the page receives a plain FossilRecord.
// =====================================================================

describe('expertService.getFossilById', () => {
  beforeEach(() => apiGetMock.mockReset());

  it('GETs /experts/fossils/:id and unwraps { success, data: FossilRecord } to the FossilRecord', async () => {
    const fullFossil = {
      id: 'f-1',
      userId: 'u-1',
      title: 'Ammonite specimen',
      latitude: -27.5,
      longitude: -58.8,
      address: 'Calle 123, Ciudad',
      fossilTypeId: 'fossil-type-1',
      materialTypeId: 'material-type-1',
      placeTypeId: 'place-type-1',
      buildingRelationId: 'building-relation-1',
      era: 'MESOZOICO',
      internetConsultation: false,
      images: [],
      featured: false,
      consent: true,
      status: 'PENDIENTE',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    apiGetMock.mockResolvedValue({
      data: { success: true, data: fullFossil },
    });

    const result = await expertService.getFossilById('f-1');

    expect(apiGetMock).toHaveBeenCalledTimes(1);
    expect(apiGetMock).toHaveBeenCalledWith('/experts/fossils/f-1');
    // The service MUST return the inner FossilRecord, not the full
    // envelope. If it returned the envelope, the page would have to
    // know the API shape and the form could not bind directly to
    // result.fossilType etc.
    expect(result).toEqual(fullFossil);
    // Regression guard: the FossilRecord fields must be at the top level
    // (proves the unwrap, not just that we returned something truthy).
    expect(result).toHaveProperty('fossilTypeId', 'fossil-type-1');
    expect(result).toHaveProperty('status', 'PENDIENTE');
    expect(result).not.toHaveProperty('success');
  });

  it('propagates errors from the API (e.g. 404 for unknown fossil)', async () => {
    // Triangulation: the service must NOT swallow errors. The edit
    // page shows a "fossil not found" message when the API rejects.
    //
    // Use mockImplementationOnce so the rejected promise is created
    // synchronously inside the call frame — this avoids the
    // "unhandled rejection" warning that mockRejectedValue triggers
    // in some vitest versions.
    apiGetMock.mockImplementationOnce(() => {
      return Promise.reject(new Error('Fósil no encontrado'));
    });

    await expect(expertService.getFossilById('missing')).rejects.toThrow(
      'Fósil no encontrado',
    );

    expect(apiGetMock).toHaveBeenCalledWith('/experts/fossils/missing');
  });
});
