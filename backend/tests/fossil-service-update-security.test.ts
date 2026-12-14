import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * Security regression tests for the generic fossil endpoints:
 *
 *   PUT /fossils/:id  (updateFossil)
 *     - req.body is whitelisted: status/userId/etc. never reach Prisma.
 *     - Only the owner or staff roles may modify a fossil.
 *     - APROBADO fossils cannot be modified through this endpoint.
 *
 *   DELETE /fossils/:id (deleteFossil)
 *     - Same ownership/staff rule.
 *
 *   GET /fossils (getFossils)
 *     - RECHAZADO fossils are excluded unless the caller is staff
 *       (includeRejected flag resolved by the controller from the JWT).
 */

const { findUniqueMock, findManyMock, countMock, updateMock, deleteMock } =
  vi.hoisted(() => ({
    findUniqueMock: vi.fn(),
    findManyMock: vi.fn(),
    countMock: vi.fn(),
    updateMock: vi.fn(),
    deleteMock: vi.fn(),
  }));

vi.mock('../src/config/database', () => ({
  default: {
    fossilRecord: {
      findUnique: findUniqueMock,
      findMany: findManyMock,
      count: countMock,
      update: updateMock,
      delete: deleteMock,
    },
  },
}));

import {
  extractCitizenEditableFields,
  updateFossil,
  deleteFossil,
  getFossils,
} from '../src/services/fossil.service';

describe('extractCitizenEditableFields', () => {
  it('keeps whitelisted fields and strips protected ones', () => {
    const result = extractCitizenEditableFields({
      title: 'Nuevo título',
      address: 'Calle 123',
      status: 'APROBADO', // protected — must be stripped
      userId: 'other-user', // protected — must be stripped
      assignedExpertId: 'exp-1', // protected — must be stripped
      featured: true, // protected — must be stripped
    });
    expect(result).toEqual({ title: 'Nuevo título', address: 'Calle 123' });
  });

  it('returns {} for null/non-object input', () => {
    expect(extractCitizenEditableFields(null)).toEqual({});
    expect(extractCitizenEditableFields(undefined)).toEqual({});
    expect(extractCitizenEditableFields('string')).toEqual({});
  });
});

describe('updateFossil — authorization + whitelist', () => {
  beforeEach(() => {
    findUniqueMock.mockReset();
    updateMock.mockReset();
    updateMock.mockResolvedValue({ id: 'fos-1' });
  });

  it('owner can update their own PENDIENTE fossil', async () => {
    findUniqueMock.mockResolvedValue({ userId: 'u-1', status: 'PENDIENTE' });
    await updateFossil('fos-1', { title: 'x' }, { userId: 'u-1', role: 'CIUDADANO' });
    expect(updateMock).toHaveBeenCalledTimes(1);
  });

  it('owner can update their own RECHAZADO fossil', async () => {
    findUniqueMock.mockResolvedValue({ userId: 'u-1', status: 'RECHAZADO' });
    await updateFossil('fos-1', { title: 'x' }, { userId: 'u-1', role: 'CIUDADANO' });
    expect(updateMock).toHaveBeenCalledTimes(1);
  });

  it('rejects a non-owner citizen with a permissions error', async () => {
    findUniqueMock.mockResolvedValue({ userId: 'u-owner', status: 'PENDIENTE' });
    await expect(
      updateFossil('fos-1', { title: 'x' }, { userId: 'u-intruder', role: 'CIUDADANO' }),
    ).rejects.toThrow(/permisos/i);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('allows staff (SUPER_ADMIN) to update fossils they do not own', async () => {
    findUniqueMock.mockResolvedValue({ userId: 'u-owner', status: 'PENDIENTE' });
    await updateFossil('fos-1', { title: 'x' }, { userId: 'admin-1', role: 'SUPER_ADMIN' });
    expect(updateMock).toHaveBeenCalledTimes(1);
  });

  it('blocks editing APROBADO fossils even for the owner', async () => {
    findUniqueMock.mockResolvedValue({ userId: 'u-1', status: 'APROBADO' });
    await expect(
      updateFossil('fos-1', { title: 'x' }, { userId: 'u-1', role: 'CIUDADANO' }),
    ).rejects.toThrow(/aprobados/i);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('throws not-found when the fossil does not exist', async () => {
    findUniqueMock.mockResolvedValue(null);
    await expect(
      updateFossil('missing', { title: 'x' }, { userId: 'u-1', role: 'CIUDADANO' }),
    ).rejects.toThrow(/no encontrado/i);
    expect(updateMock).not.toHaveBeenCalled();
  });
});

describe('deleteFossil — authorization', () => {
  beforeEach(() => {
    findUniqueMock.mockReset();
    deleteMock.mockReset();
    deleteMock.mockResolvedValue({});
  });

  it('owner can delete their own fossil', async () => {
    findUniqueMock.mockResolvedValue({ userId: 'u-1', status: 'PENDIENTE' });
    await deleteFossil('fos-1', { userId: 'u-1', role: 'CIUDADANO' });
    expect(deleteMock).toHaveBeenCalledTimes(1);
  });

  it('non-owner citizen cannot delete someone else\'s fossil', async () => {
    findUniqueMock.mockResolvedValue({ userId: 'u-owner', status: 'PENDIENTE' });
    await expect(
      deleteFossil('fos-1', { userId: 'u-intruder', role: 'CIUDADANO' }),
    ).rejects.toThrow(/permisos/i);
    expect(deleteMock).not.toHaveBeenCalled();
  });
});

describe('getFossils — rejected visibility', () => {
  beforeEach(() => {
    findManyMock.mockReset();
    countMock.mockReset();
    findManyMock.mockResolvedValue([]);
    countMock.mockResolvedValue(0);
  });

  it('excludes RECHAZADO fossils for public/anonymous callers', async () => {
    await getFossils(1, 10);
    const args = findManyMock.mock.calls[0][0];
    expect(args.where).toEqual({ status: { not: 'RECHAZADO' } });
  });

  it('excludes RECHAZADO fossils when includeRejected is false', async () => {
    await getFossils(1, 10, { includeRejected: false });
    const args = findManyMock.mock.calls[0][0];
    expect(args.where).toEqual({ status: { not: 'RECHAZADO' } });
  });

  it('includes all statuses when includeRejected is true (staff)', async () => {
    await getFossils(1, 10, { includeRejected: true });
    const args = findManyMock.mock.calls[0][0];
    expect(args.where).toEqual({});
  });
});
