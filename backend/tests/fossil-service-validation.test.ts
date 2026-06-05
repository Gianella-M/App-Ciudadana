import { describe, it, expect } from 'vitest';
import {
  buildApproveTransactionOps,
  buildRejectTransactionOps,
  assertRejectCommentProvided,
} from '../src/services/fossil.service';

/**
 * WU2 acceptance tests — pure helpers extracted from the
 * approve/reject service flow.
 *
 * Design contract:
 *   - approveFossil(id, expertId, comment?) uses a Prisma $transaction
 *     that performs an update on FossilRecord.status and creates a
 *     Validation record.
 *   - rejectFossil(id, expertId, comment) does the same with status=RECHAZADO
 *     and REQUIRES a non-empty comment.
 *
 * The actual `prisma.$transaction` call is wired in the service function;
 * what we test here is the SHAPE of the operations the service will
 * submit, and the comment validator. Both are pure and need zero mocks.
 */

describe('buildApproveTransactionOps', () => {
  it('builds an update op targeting the fossil with status=APROBADO', () => {
    const ops = buildApproveTransactionOps('fos-1', 'exp-1', 'good');
    expect(ops.update.where).toEqual({ id: 'fos-1' });
    expect(ops.update.data).toEqual({ status: 'APROBADO' });
  });

  it('builds a Validation create op with fossilId, expertId, status, and comment', () => {
    const ops = buildApproveTransactionOps('fos-1', 'exp-1', 'good specimen');
    expect(ops.create.data).toEqual({
      fossilId: 'fos-1',
      expertId: 'exp-1',
      status: 'APROBADO',
      comment: 'good specimen',
    });
  });

  it('persists the comment as null when approve is called without one', () => {
    const ops = buildApproveTransactionOps('fos-1', 'exp-1');
    expect(ops.create.data.comment).toBeNull();
  });

  it('persists the comment as null when approve is called with undefined explicitly', () => {
    const ops = buildApproveTransactionOps('fos-1', 'exp-1', undefined);
    expect(ops.create.data.comment).toBeNull();
  });

  it('does not leak expertObservations in the update payload (schema field was removed)', () => {
    const ops = buildApproveTransactionOps('fos-1', 'exp-1', 'note');
    // The update payload must only flip status; the phantom expertObservations
    // field must be gone (WU1 dropped it from the schema).
    expect(ops.update.data).not.toHaveProperty('expertObservations');
    expect(ops.create.data).not.toHaveProperty('expertObservations');
  });
});

describe('buildRejectTransactionOps', () => {
  it('builds an update op targeting the fossil with status=RECHAZADO', () => {
    const ops = buildRejectTransactionOps('fos-1', 'exp-1', 'insufficient evidence');
    expect(ops.update.where).toEqual({ id: 'fos-1' });
    expect(ops.update.data).toEqual({ status: 'RECHAZADO' });
  });

  it('builds a Validation create op with the provided comment', () => {
    const ops = buildRejectTransactionOps('fos-1', 'exp-1', 'wrong location');
    expect(ops.create.data).toEqual({
      fossilId: 'fos-1',
      expertId: 'exp-1',
      status: 'RECHAZADO',
      comment: 'wrong location',
    });
  });

  it('does not write to expertObservations on the fossil (uses Validation record instead)', () => {
    const ops = buildRejectTransactionOps('fos-1', 'exp-1', 'no good');
    expect(ops.update.data).not.toHaveProperty('expertObservations');
    expect(ops.update.data).toEqual({ status: 'RECHAZADO' });
  });
});

describe('assertRejectCommentProvided', () => {
  it('does not throw for a non-empty string comment', () => {
    expect(() => assertRejectCommentProvided('valid comment')).not.toThrow();
  });

  it('throws when comment is undefined', () => {
    expect(() => assertRejectCommentProvided(undefined)).toThrow(
      /comentario/i,
    );
  });

  it('throws when comment is an empty string', () => {
    expect(() => assertRejectCommentProvided('')).toThrow(/comentario/i);
  });

  it('throws when comment is whitespace-only', () => {
    expect(() => assertRejectCommentProvided('   ')).toThrow(/comentario/i);
  });

  it('throws when comment is null', () => {
    expect(() => assertRejectCommentProvided(null)).toThrow(/comentario/i);
  });

  it('throws when comment is a non-string value', () => {
    expect(() => assertRejectCommentProvided(123 as unknown as string)).toThrow(
      /comentario/i,
    );
  });
});
