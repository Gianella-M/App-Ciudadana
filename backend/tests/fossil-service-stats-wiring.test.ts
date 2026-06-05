import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * WU3 acceptance tests — exercise the actual `prisma.fossilRecord.count`
 * calls in `getStats` to prove the service wires Promise.all correctly.
 *
 * Why a separate file: mocking `../config/database` pulls prisma in as
 * a vi.mock factory, so we keep it isolated from the pure-helper test
 * file (which needs the REAL prisma types).
 *
 * Follows the same pattern as `fossil-service-transaction.test.ts`.
 */

const { pendingCountMock, approvedCountMock, rejectedCountMock } = vi.hoisted(
  () => ({
    pendingCountMock: vi.fn(),
    approvedCountMock: vi.fn(),
    rejectedCountMock: vi.fn(),
  }),
);

vi.mock('../src/config/database', () => ({
  default: {
    fossilRecord: {
      count: (args: unknown) => {
        // Dispatch to the correct mock by status in the `where` clause.
        // This mirrors how Prisma's chained API would route the calls.
        const where = (args as { where?: { status?: string } }).where;
        if (where?.status === 'PENDIENTE') return pendingCountMock(args);
        if (where?.status === 'APROBADO') return approvedCountMock(args);
        if (where?.status === 'RECHAZADO') return rejectedCountMock(args);
        throw new Error('Unexpected where clause: ' + JSON.stringify(where));
      },
    },
  },
}));

import { getStats } from '../src/services/fossil.service';

describe('getStats — wires 3 prisma.count calls into Promise.all', () => {
  beforeEach(() => {
    pendingCountMock.mockReset();
    approvedCountMock.mockReset();
    rejectedCountMock.mockReset();
    pendingCountMock.mockResolvedValue(10);
    approvedCountMock.mockResolvedValue(35);
    rejectedCountMock.mockResolvedValue(5);
  });

  it('queries the pending count with status=PENDIENTE', async () => {
    await getStats();
    expect(pendingCountMock).toHaveBeenCalledTimes(1);
    expect(pendingCountMock).toHaveBeenCalledWith({
      where: { status: 'PENDIENTE' },
    });
  });

  it('queries the approved count with status=APROBADO', async () => {
    await getStats();
    expect(approvedCountMock).toHaveBeenCalledTimes(1);
    expect(approvedCountMock).toHaveBeenCalledWith({
      where: { status: 'APROBADO' },
    });
  });

  it('queries the rejected count with status=RECHAZADO', async () => {
    await getStats();
    expect(rejectedCountMock).toHaveBeenCalledTimes(1);
    expect(rejectedCountMock).toHaveBeenCalledWith({
      where: { status: 'RECHAZADO' },
    });
  });

  it('returns { pending, approved, rejected } with the three counts', async () => {
    pendingCountMock.mockResolvedValue(7);
    approvedCountMock.mockResolvedValue(13);
    rejectedCountMock.mockResolvedValue(21);
    const stats = await getStats();
    expect(stats).toEqual({ pending: 7, approved: 13, rejected: 21 });
  });

  it('returns zero counts when the database is empty', async () => {
    pendingCountMock.mockResolvedValue(0);
    approvedCountMock.mockResolvedValue(0);
    rejectedCountMock.mockResolvedValue(0);
    const stats = await getStats();
    expect(stats).toEqual({ pending: 0, approved: 0, rejected: 0 });
  });
});
