import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Response } from 'express';

/**
 * WU3 controller tests — Task 3.1 (handler) and Task 3.2 (route).
 *
 * Acceptance criteria from the design (PUT /api/experts/fossils/:id):
 *   - Reads editable fields from req.body
 *   - Calls fossilService.updateFossilByExpert(id, data)
 *   - Returns { success: true, data: <updated fossil> } on success
 *   - 404 when the service throws a NotFound error
 *   - 400 when the service throws a non-NotFound error
 *     (e.g. "Solo se pueden editar fósiles en estado PENDIENTE")
 *
 * The fossil.service module is mocked so we can assert on the EXACT
 * arguments the controller hands to the service.
 */

const { updateFossilByExpertMock } = vi.hoisted(() => ({
  updateFossilByExpertMock: vi.fn(),
}));

vi.mock('../src/services/fossil.service', async (importOriginal) => {
  // Keep all the pure helpers (extractEditableFields) REAL, but swap the
  // Prisma-backed `updateFossilByExpert` for a mock. The controller calls
  // both: it whitelists the body with the real helper, then hands the
  // whitelisted data to the mocked service function.
  const actual = await importOriginal<typeof import('../src/services/fossil.service')>();
  return {
    ...actual,
    updateFossilByExpert: updateFossilByExpertMock,
  };
});

import { editFossil } from '../src/controllers/expert.controller';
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

describe('expert.controller.editFossil', () => {
  beforeEach(() => {
    updateFossilByExpertMock.mockReset();
    updateFossilByExpertMock.mockResolvedValue({
      id: 'fos-1',
      status: 'PENDIENTE',
      title: 'new',
    });
  });

  it('calls the service with req.params.id and the editable fields from req.body', async () => {
    const req = makeReq({
      userId: 'exp-42',
      params: { id: 'fos-1' } as any,
      body: {
        title: 'new',
        description: 'desc',
        fossilTypeId: 'fossil-type-1',
        materialTypeId: 'material-type-1',
        placeTypeId: 'place-type-1',
        buildingRelationId: 'building-relation-1',
        era: 'CENOZOICO',
        latitude: -27.5,
        longitude: -58.8,
      },
    });
    const res = makeRes();

    await editFossil(req, res);

    expect(updateFossilByExpertMock).toHaveBeenCalledTimes(1);
    const [fossilId, data] = updateFossilByExpertMock.mock.calls[0];
    expect(fossilId).toBe('fos-1');
    expect(data).toEqual({
      title: 'new',
      description: 'desc',
      fossilTypeId: 'fossil-type-1',
      materialTypeId: 'material-type-1',
      placeTypeId: 'place-type-1',
      buildingRelationId: 'building-relation-1',
      era: 'CENOZOICO',
      latitude: -27.5,
      longitude: -58.8,
    });
  });

  it('strips non-editable fields (status, userId) from req.body before calling the service', async () => {
    // Triangulation: locks in the contract that the controller never lets
    // a malicious client rewrite `status` (forcing APROBADO) or change
    // `userId` to a different citizen.
    const req = makeReq({
      userId: 'exp-42',
      params: { id: 'fos-1' } as any,
      body: {
        title: 'new',
        status: 'APROBADO', // MUST be stripped
        userId: 'attacker', // MUST be stripped
      },
    });
    const res = makeRes();

    await editFossil(req, res);

    const data = updateFossilByExpertMock.mock.calls[0][1];
    expect(data).toEqual({ title: 'new' });
    expect(data).not.toHaveProperty('status');
    expect(data).not.toHaveProperty('userId');
  });

  it('responds 200 with { success: true, data: fossil } on success', async () => {
    const updatedFossil = { id: 'fos-1', status: 'PENDIENTE', title: 'new' };
    updateFossilByExpertMock.mockResolvedValue(updatedFossil);
    const req = makeReq({
      userId: 'exp-42',
      params: { id: 'fos-1' } as any,
      body: { title: 'new' },
    });
    const res = makeRes();

    await editFossil(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ success: true, data: updatedFossil });
  });

  it('responds 404 when the service throws a "Fósil no encontrado" error', async () => {
    updateFossilByExpertMock.mockRejectedValue(
      new Error('Fósil no encontrado'),
    );
    const req = makeReq({
      userId: 'exp-42',
      params: { id: 'missing' } as any,
      body: { title: 'x' },
    });
    const res = makeRes();

    await editFossil(req, res);

    expect(res.statusCode).toBe(404);
    expect(res.body).toEqual({
      success: false,
      message: 'Fósil no encontrado',
    });
  });

  it('responds 400 with the "PENDIENTE" message when the fossil is not editable', async () => {
    updateFossilByExpertMock.mockRejectedValue(
      new Error('Solo se pueden editar fósiles en estado PENDIENTE'),
    );
    const req = makeReq({
      userId: 'exp-42',
      params: { id: 'fos-1' } as any,
      body: { title: 'x' },
    });
    const res = makeRes();

    await editFossil(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({
      success: false,
      message: 'Solo se pueden editar fósiles en estado PENDIENTE',
    });
  });

  it('responds 400 with the error message for other service errors (e.g. DB failure)', async () => {
    updateFossilByExpertMock.mockRejectedValue(new Error('DB down'));
    const req = makeReq({
      userId: 'exp-42',
      params: { id: 'fos-1' } as any,
      body: { title: 'x' },
    });
    const res = makeRes();

    await editFossil(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ success: false, message: 'DB down' });
  });

  it('does not read req.userId (edit is on the fossil, not the expert)', async () => {
    // Triangulation: the controller does NOT pass req.userId to the service
    // (unlike approve/reject, which need expertId for the Validation record).
    // Edit only touches the fossil itself.
    const req = makeReq({
      userId: 'exp-42',
      params: { id: 'fos-1' } as any,
      body: { title: 'new' },
    });
    const res = makeRes();

    await editFossil(req, res);

    const args = updateFossilByExpertMock.mock.calls[0];
    // Only 2 args: id, data. No expertId.
    expect(args).toHaveLength(2);
  });
});
