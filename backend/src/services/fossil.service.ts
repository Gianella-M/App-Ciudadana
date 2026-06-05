import prisma from '../config/database';
import { ApprovalStatus } from '@prisma/client';

export const createFossil = async (userId: string, data: any) => {
  return await prisma.fossilRecord.create({
    data: {
      userId,
      ...data,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });
};

export const getFossils = async (page: number = 1, pageSize: number = 10) => {
  const skip = (page - 1) * pageSize;
  const [data, total] = await Promise.all([
    prisma.fossilRecord.findMany({
      skip,
      take: pageSize,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    }),
    prisma.fossilRecord.count(),
  ]);

  return {
    data,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
};

export const getFossilById = async (id: string) => {
  const fossil = await prisma.fossilRecord.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  if (!fossil) {
    throw new Error('Fósil no encontrado');
  }

  return fossil;
};

export const getApprovedFossils = async () => {
  return await prisma.fossilRecord.findMany({
    where: { status: ApprovalStatus.APROBADO },
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
};

export const getMyFossils = async (userId: string) => {
  return await prisma.fossilRecord.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });
};

export const updateFossil = async (id: string, data: any) => {
  return await prisma.fossilRecord.update({
    where: { id },
    data,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });
};

export const deleteFossil = async (id: string) => {
  await prisma.fossilRecord.delete({
    where: { id },
  });
};

// =====================================================================
// WU2: approve/reject rewrite — pure helpers + Prisma $transaction
// =====================================================================

/**
 * Shape of the two Prisma operations submitted to a $transaction
 * for an approve/reject flow. Kept as a plain object so it can be
 * unit-tested without spinning up a real database.
 */
export interface TransactionOps {
  update: { where: { id: string }; data: { status: ApprovalStatus } };
  create: {
    data: {
      fossilId: string;
      expertId: string;
      status: ApprovalStatus;
      comment: string | null;
    };
  };
}

/**
 * Build the Prisma operations for approving a fossil.
 * The fossil's status flips to APROBADO AND a Validation record is
 * created with the supplied comment (or null when no comment given).
 */
export function buildApproveTransactionOps(
  fossilId: string,
  expertId: string,
  comment?: string,
): TransactionOps {
  return {
    update: {
      where: { id: fossilId },
      data: { status: ApprovalStatus.APROBADO },
    },
    create: {
      data: {
        fossilId,
        expertId,
        status: ApprovalStatus.APROBADO,
        comment: comment ?? null,
      },
    },
  };
}

/**
 * Build the Prisma operations for rejecting a fossil.
 * The fossil's status flips to RECHAZADO AND a Validation record is
 * created with the mandatory comment.
 *
 * NOTE: the caller MUST validate the comment is non-empty before
 * calling this (use `assertRejectCommentProvided`). The service-level
 * `rejectFossil` is internal and trusts its inputs; the controller
 * is the boundary that rejects empty comments with HTTP 400.
 */
export function buildRejectTransactionOps(
  fossilId: string,
  expertId: string,
  comment: string,
): TransactionOps {
  return {
    update: {
      where: { id: fossilId },
      data: { status: ApprovalStatus.RECHAZADO },
    },
    create: {
      data: {
        fossilId,
        expertId,
        status: ApprovalStatus.RECHAZADO,
        comment,
      },
    },
  };
}

/**
 * Throws when a reject comment is missing, empty, or not a string.
 * Pure — no side effects, no mocks needed.
 */
export function assertRejectCommentProvided(
  comment: unknown,
): asserts comment is string {
  if (typeof comment !== 'string' || comment.trim() === '') {
    throw new Error('Se requiere un comentario para rechazar un fósil');
  }
}

/**
 * Approve a fossil atomically: update its status to APROBADO and
 * create a Validation record (audit trail) in a single Prisma
 * transaction. Both ops succeed or both roll back.
 *
 * @param id        fossil id
 * @param expertId  expert's user id (from auth context, NOT from body)
 * @param comment   optional expert comment; persisted as `null` when omitted
 */
export const approveFossil = async (
  id: string,
  expertId: string,
  comment?: string,
) => {
  const ops = buildApproveTransactionOps(id, expertId, comment);
  const [fossil] = await prisma.$transaction([
    prisma.fossilRecord.update(ops.update),
    prisma.validation.create(ops.create),
  ]);
  return fossil;
};

/**
 * Reject a fossil atomically: update its status to RECHAZADO and
 * create a Validation record with the mandatory comment, in a single
 * Prisma transaction. Both ops succeed or both roll back.
 *
 * @param id        fossil id
 * @param expertId  expert's user id (from auth context, NOT from body)
 * @param comment   REQUIRED expert comment explaining the rejection
 */
export const rejectFossil = async (
  id: string,
  expertId: string,
  comment: string,
) => {
  const ops = buildRejectTransactionOps(id, expertId, comment);
  const [fossil] = await prisma.$transaction([
    prisma.fossilRecord.update(ops.update),
    prisma.validation.create(ops.create),
  ]);
  return fossil;
};

export const getPendingFossils = async () => {
  return await prisma.fossilRecord.findMany({
    where: { status: ApprovalStatus.PENDIENTE },
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });
};
