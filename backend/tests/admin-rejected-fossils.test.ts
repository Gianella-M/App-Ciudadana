import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * Tests for GET /api/admin/fossils/rejected backing logic:
 *   - buildRejectedFossilsWhere (pure): status scope, text search,
 *     rejection-date range filters.
 *   - pickRejectionValidation (pure): selects the Validation matching
 *     the current rejection; null when none exists.
 *   - getRejectedFossils (wiring): paginates, includes relations, and
 *     attaches `rejection` to each returned fossil.
 */

const { findManyMock, countMock } = vi.hoisted(() => ({
  findManyMock: vi.fn(),
  countMock: vi.fn(),
}));

vi.mock('../src/config/database', () => ({
  default: {
    fossilRecord: {
      findMany: findManyMock,
      count: countMock,
    },
  },
}));

import {
  buildRejectedFossilsWhere,
  pickRejectionValidation,
  getRejectedFossils,
  REJECTED_SEARCH_FIELDS,
} from '../src/services/admin.service';

describe('buildRejectedFossilsWhere', () => {
  it('always scopes to status RECHAZADO', () => {
    const where = buildRejectedFossilsWhere({});
    expect(where.status).toBe('RECHAZADO');
  });

  it('adds an OR clause over whitelisted fields when search is provided', () => {
    const where = buildRejectedFossilsWhere({ search: 'mito' });
    const or = where.OR as Record<string, unknown>[];
    expect(or).toHaveLength(REJECTED_SEARCH_FIELDS.length);
    expect(or[0]).toEqual({ title: { contains: 'mito', mode: 'insensitive' } });
    expect(where.validations).toBeUndefined();
  });

  it('ignores blank/whitespace search terms', () => {
    const where = buildRejectedFossilsWhere({ search: '   ' });
    expect(where.OR).toBeUndefined();
  });

  it('filters by rejection date range via validations.some', () => {
    const dateFrom = new Date('2026-01-01T00:00:00Z');
    const dateTo = new Date('2026-02-01T00:00:00Z');
    const where = buildRejectedFossilsWhere({ dateFrom, dateTo });
    expect(where.validations).toEqual({
      some: {
        status: 'RECHAZADO',
        validatedAt: { gte: dateFrom, lte: dateTo },
      },
    });
  });

  it('supports a single bound (dateFrom only)', () => {
    const dateFrom = new Date('2026-01-01T00:00:00Z');
    const where = buildRejectedFossilsWhere({ dateFrom });
    expect(where.validations).toEqual({
      some: { status: 'RECHAZADO', validatedAt: { gte: dateFrom } },
    });
  });
});

describe('pickRejectionValidation', () => {
  it('returns null for empty/missing validations', () => {
    expect(pickRejectionValidation(undefined)).toBeNull();
    expect(pickRejectionValidation(null)).toBeNull();
    expect(pickRejectionValidation([])).toBeNull();
  });

  it('returns the first (most recent, desc-ordered) RECHAZADO validation', () => {
    const older = { status: 'RECHAZADO', id: 'v-old' };
    const newer = { status: 'RECHAZADO', id: 'v-new' };
    const approved = { status: 'APROBADO', id: 'v-app' };
    // Order simulates validatedAt DESC: newest rejection first.
    const result = pickRejectionValidation([newer, approved, older]);
    expect(result).toBe(newer);
  });

  it('returns null when validations exist but none is RECHAZADO', () => {
    expect(
      pickRejectionValidation([{ status: 'APROBADO' }, { status: 'PENDIENTE' }]),
    ).toBeNull();
  });
});

describe('getRejectedFossils — prisma wiring', () => {
  beforeEach(() => {
    findManyMock.mockReset();
    countMock.mockReset();
    findManyMock.mockResolvedValue([]);
    countMock.mockResolvedValue(0);
  });

  it('queries fossils with status RECHAZADO, pagination and ordered includes', async () => {
    await getRejectedFossils({ page: 2, pageSize: 10 });

    expect(findManyMock).toHaveBeenCalledTimes(1);
    const args = findManyMock.mock.calls[0][0];
    expect(args.where.status).toBe('RECHAZADO');
    expect(args.skip).toBe(10);
    expect(args.take).toBe(10);
    expect(args.include.user).toBeDefined();
    expect(args.include.images).toBeDefined();
    expect(args.include.fossilTypeModel).toBeDefined();
    expect(args.include.validations.orderBy).toEqual({ validatedAt: 'desc' });
    expect(args.include.validations.include.expert).toBeDefined();
    expect(countMock).toHaveBeenCalledWith({ where: args.where });
  });

  it('returns paginated envelope with totalPages', async () => {
    countMock.mockResolvedValue(25);
    const result = await getRejectedFossils({ page: 1, pageSize: 10 });
    expect(result).toEqual({
      data: [],
      total: 25,
      page: 1,
      pageSize: 10,
      totalPages: 3,
    });
  });

  it('attaches `rejection` (latest RECHAZADO validation) to each fossil', async () => {
    findManyMock.mockResolvedValue([
      {
        id: 'f-1',
        validations: [
          { id: 'v-2', status: 'RECHAZADO', comment: 'newest', expert: { id: 'e-1' } },
          { id: 'v-1', status: 'APROBADO', comment: 'older' },
        ],
      },
      { id: 'f-2', validations: [] },
    ]);
    countMock.mockResolvedValue(2);

    const result = await getRejectedFossils({ page: 1, pageSize: 10 });

    expect(result.data[0].rejection).toMatchObject({ id: 'v-2', comment: 'newest' });
    expect(result.data[1].rejection).toBeNull();
  });
});
