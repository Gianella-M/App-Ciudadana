import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * WU2 triangulation — exercise the actual `prisma.$transaction` call
 * in `approveFossil` / `rejectFossil` to prove the service functions
 * wire the pure helpers to Prisma correctly.
 *
 * Why a separate file: mocking the `../config/database` module pulls
 * prisma in as a vi.mock factory, so we keep it isolated from the
 * pure-helper test file which needs the REAL prisma type.
 */

// vi.mock factories are hoisted to the top of the file, so the
// mock handles themselves must also be hoisted via vi.hoisted.
const { txMock, updateMock, createMock } = vi.hoisted(() => ({
  txMock: vi.fn(async (ops: unknown[]) => ops), // returns the array as-is
  updateMock: vi.fn((args: unknown) => ({ kind: 'update', args })),
  createMock: vi.fn((args: unknown) => ({ kind: 'create', args })),
}));

vi.mock('../src/config/database', () => ({
  default: {
    $transaction: txMock,
    fossilRecord: { update: updateMock },
    validation: { create: createMock },
  },
}));

import {
  approveFossil,
  rejectFossil,
} from '../src/services/fossil.service';

describe('approveFossil — wires builder to prisma.$transaction', () => {
  beforeEach(() => {
    txMock.mockClear();
    updateMock.mockClear();
    createMock.mockClear();
    txMock.mockImplementation(async (ops: unknown[]) => ops);
  });

  it('calls prisma.$transaction with exactly two operations: update + create', async () => {
    await approveFossil('fos-1', 'exp-1', 'good');
    expect(txMock).toHaveBeenCalledTimes(1);
    const ops = txMock.mock.calls[0][0] as unknown[];
    expect(ops).toHaveLength(2);
  });

  it('update op targets the fossil id and sets status=APROBADO', async () => {
    await approveFossil('fos-7', 'exp-7', 'note');
    const updateArg = updateMock.mock.calls[0][0];
    expect(updateArg).toEqual({
      where: { id: 'fos-7' },
      data: { status: 'APROBADO' },
    });
  });

  it('create op carries fossilId, expertId, status=APROBADO, and the comment', async () => {
    await approveFossil('fos-7', 'exp-7', 'clean specimen');
    const createArg = createMock.mock.calls[0][0];
    expect(createArg).toEqual({
      data: {
        fossilId: 'fos-7',
        expertId: 'exp-7',
        status: 'APROBADO',
        comment: 'clean specimen',
      },
    });
  });

  it('passes comment=null to Validation when no comment is provided', async () => {
    await approveFossil('fos-7', 'exp-7');
    const createArg = createMock.mock.calls[0][0];
    expect((createArg as { data: { comment: unknown } }).data.comment).toBeNull();
  });
});

describe('rejectFossil — wires builder to prisma.$transaction', () => {
  beforeEach(() => {
    txMock.mockClear();
    updateMock.mockClear();
    createMock.mockClear();
    txMock.mockImplementation(async (ops: unknown[]) => ops);
  });

  it('calls prisma.$transaction with exactly two operations: update + create', async () => {
    await rejectFossil('fos-1', 'exp-1', 'not valid');
    expect(txMock).toHaveBeenCalledTimes(1);
    const ops = txMock.mock.calls[0][0] as unknown[];
    expect(ops).toHaveLength(2);
  });

  it('update op targets the fossil id and sets status=RECHAZADO', async () => {
    await rejectFossil('fos-9', 'exp-9', 'wrong');
    const updateArg = updateMock.mock.calls[0][0];
    expect(updateArg).toEqual({
      where: { id: 'fos-9' },
      data: { status: 'RECHAZADO' },
    });
  });

  it('create op carries fossilId, expertId, status=RECHAZADO, and the comment', async () => {
    await rejectFossil('fos-9', 'exp-9', 'wrong location');
    const createArg = createMock.mock.calls[0][0];
    expect(createArg).toEqual({
      data: {
        fossilId: 'fos-9',
        expertId: 'exp-9',
        status: 'RECHAZADO',
        comment: 'wrong location',
      },
    });
  });
});
