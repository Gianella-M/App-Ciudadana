import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * WU3 acceptance tests — exercise the actual `prisma.fossilRecord.findUnique`
 * and `prisma.fossilRecord.update` calls in `updateFossilByExpert` to prove
 * the service:
 *   1. Looks up the fossil first
 *   2. Throws a NotFound-shaped error when the fossil does not exist
 *   3. Throws when the fossil is not in PENDIENTE status (cannot edit APROBADO / RECHAZADO)
 *   4. Updates the fossil with the provided editable fields
 *   5. Returns the updated record
 *
 * Mock strategy mirrors `fossil-service-transaction.test.ts`:
 * vi.hoisted provides the mock handles; vi.mock provides the database
 * module that the service imports.
 */

const { findUniqueMock, updateMock } = vi.hoisted(() => ({
  findUniqueMock: vi.fn(),
  updateMock: vi.fn(),
}));

vi.mock('../src/config/database', () => ({
  default: {
    fossilRecord: {
      findUnique: findUniqueMock,
      update: updateMock,
    },
  },
}));

import { updateFossilByExpert } from '../src/services/fossil.service';

describe('updateFossilByExpert — PENDIENTE gate + update', () => {
  beforeEach(() => {
    findUniqueMock.mockReset();
    updateMock.mockReset();
  });

  it('returns the updated fossil on the happy path (PENDIENTE -> updated)', async () => {
    findUniqueMock.mockResolvedValue({
      id: 'fos-1',
      status: 'PENDIENTE',
      title: 'old',
    });
    const updatedRecord = {
      id: 'fos-1',
      status: 'PENDIENTE',
      title: 'new',
    };
    updateMock.mockResolvedValue(updatedRecord);

    const result = await updateFossilByExpert('fos-1', { title: 'new' });

    expect(findUniqueMock).toHaveBeenCalledTimes(1);
    expect(findUniqueMock).toHaveBeenCalledWith({ where: { id: 'fos-1' } });
    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(result).toBe(updatedRecord);
  });

  it('throws a "not found" error when the fossil does not exist', async () => {
    findUniqueMock.mockResolvedValue(null);

    await expect(
      updateFossilByExpert('missing-id', { title: 'x' }),
    ).rejects.toThrow(/no encontrado/i);
    // The update MUST NOT run if the fossil was not found.
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('throws a "PENDIENTE" error when the fossil is already APROBADO', async () => {
    findUniqueMock.mockResolvedValue({
      id: 'fos-2',
      status: 'APROBADO',
    });

    await expect(
      updateFossilByExpert('fos-2', { title: 'x' }),
    ).rejects.toThrow(/PENDIENTE/i);
    // The update MUST NOT run if the fossil is not editable.
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('throws a "PENDIENTE" error when the fossil is already RECHAZADO', async () => {
    findUniqueMock.mockResolvedValue({
      id: 'fos-3',
      status: 'RECHAZADO',
    });

    await expect(
      updateFossilByExpert('fos-3', { title: 'x' }),
    ).rejects.toThrow(/PENDIENTE/i);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('calls update with the supplied editable fields and the correct where clause', async () => {
    findUniqueMock.mockResolvedValue({
      id: 'fos-4',
      status: 'PENDIENTE',
    });
    updateMock.mockResolvedValue({ id: 'fos-4', status: 'PENDIENTE' });

    await updateFossilByExpert('fos-4', {
      title: 'New title',
      description: 'New desc',
      fossilType: 'VERTEBRADO',
      era: 'CENOZOICO',
      buildingRelation: 'PROPIETARIO',
      latitude: -27.5,
      longitude: -58.8,
    });

    expect(updateMock).toHaveBeenCalledTimes(1);
    const updateArg = updateMock.mock.calls[0][0] as any;
    expect(updateArg.where).toEqual({ id: 'fos-4' });
    expect(updateArg.data).toEqual({
      title: 'New title',
      description: 'New desc',
      fossilType: 'VERTEBRADO',
      era: 'CENOZOICO',
      buildingRelation: 'PROPIETARIO',
      latitude: -27.5,
      longitude: -58.8,
    });
  });

  it('does not include `status` in the update payload (status must stay PENDIENTE)', async () => {
    // Triangulation: even if the helper passed `status` somehow, the update
    // MUST NOT change it. The pure helper extractEditableFields already strips
    // it, but the contract is "status is preserved as PENDIENTE" and we lock
    // that in at the service layer too.
    findUniqueMock.mockResolvedValue({ id: 'fos-5', status: 'PENDIENTE' });
    updateMock.mockResolvedValue({ id: 'fos-5', status: 'PENDIENTE' });

    await updateFossilByExpert('fos-5', { title: 'x' } as any);

    const updateArg = updateMock.mock.calls[0][0] as any;
    expect(updateArg.data).not.toHaveProperty('status');
  });
});
