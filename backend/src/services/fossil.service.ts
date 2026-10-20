import prisma from '../config/database';
import { ApprovalStatus } from '@prisma/client';

export const createFossil = async (userId: string, data: any, imagePaths: string[]) => {
  // Extract catalog IDs from the request data
  const { fossilTypeId, materialTypeId, placeTypeId, buildingRelationId, ...restData } = data;

  return await prisma.fossilRecord.create({
    data: {
      userId,
      ...restData,
      // Use catalog IDs exclusively
      fossilTypeId,
      materialTypeId,
      placeTypeId,
      buildingRelationId,
      images: {
        create: imagePaths.map((imagePath, i) => ({
          imagePath,
          order: i,
          isPrimary: i === 0,
        })),
      },
    },
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      images: {
        orderBy: { order: 'asc' },
      },
      fossilTypeModel: true,
      materialTypeModel: true,
      placeTypeModel: true,
      buildingRelationModel: true,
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
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          images: true,
          fossilTypeModel: true,
          materialTypeModel: true,
          placeTypeModel: true,
          buildingRelationModel: true,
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
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      images: true,
      fossilTypeModel: true,
      materialTypeModel: true,
      placeTypeModel: true,
      buildingRelationModel: true,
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
          firstName: true,
          lastName: true,
        },
      },
      images: true,
      fossilTypeModel: true,
      materialTypeModel: true,
      placeTypeModel: true,
      buildingRelationModel: true,
    },
  });
};

export const getMyFossils = async (userId: string) => {
  return await prisma.fossilRecord.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    include: {
      images: true,
      fossilTypeModel: true,
      materialTypeModel: true,
      placeTypeModel: true,
      buildingRelationModel: true,
    },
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
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      images: true,
      fossilTypeModel: true,
      materialTypeModel: true,
      placeTypeModel: true,
      buildingRelationModel: true,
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
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      images: true,
      fossilTypeModel: true,
      materialTypeModel: true,
      placeTypeModel: true,
      buildingRelationModel: true,
    },
  });
};

// =====================================================================
// WU3: stats endpoint + expert edit endpoint — pure helpers + service
// =====================================================================

/**
 * Shape of the JSON response for GET /api/experts/stats.
 * Spec: design.md → Data Flow: Dashboard Stats (R5).
 */
export interface StatsResponse {
  pending: number;
  approved: number;
  rejected: number;
}

/**
 * Build the stats response object from three counts.
 * Pure — no side effects, no mocks needed.
 *
 * The field ORDER is part of the contract (pending first, then
 * approved, then rejected) because the dashboard renders the cards
 * in that order. Adding or reordering fields here is a breaking
 * change for the frontend.
 */
export function buildStatsResponse(
  pending: number,
  approved: number,
  rejected: number,
): StatsResponse {
  return { pending, approved, rejected };
}

/**
 * Server-side counts of fossils in each approval status.
 * Uses Promise.all so the three count queries run in parallel
 * (the alternative would be 3 sequential round-trips).
 *
 * The WU2 design rejected client-side `.filter()` on a paginated
 * batch because it gives wrong numbers when the total exceeds
 * pageSize. This is the source of truth.
 */
export const getStats = async (): Promise<StatsResponse> => {
  const [pending, approved, rejected] = await Promise.all([
    prisma.fossilRecord.count({ where: { status: ApprovalStatus.PENDIENTE } }),
    prisma.fossilRecord.count({ where: { status: ApprovalStatus.APROBADO } }),
    prisma.fossilRecord.count({ where: { status: ApprovalStatus.RECHAZADO } }),
  ]);
  return buildStatsResponse(pending, approved, rejected);
};

/**
 * The fields the expert is allowed to edit on a PENDIENTE fossil.
 * Source of truth: spec.md → Requirement: Expert Can Edit Fossil Data.
 * Centralized as a `const` so the controller, the service, and the
 * tests can all reference the same list.
 */
export const EDITABLE_FOSSIL_FIELDS = [
  'title',
  'description',
  'fossilTypeId',
  'materialTypeId',
  'placeTypeId',
  'buildingRelationId',
  'era',
  'latitude',
  'longitude',
] as const;

export type EditableFossilField = (typeof EDITABLE_FOSSIL_FIELDS)[number];
export type EditableFossilData = Partial<{
  [K in EditableFossilField]: unknown;
}>;

/**
 * Whitelist the editable fields from a request body.
 *
 * Why: a client could try to rewrite `status`, `userId`, or any
 * other read-only field by passing it in the body. The Prisma
 * update call would happily persist them. This helper is the
 * single guard point.
 *
 * Pure — defensive against null/undefined/non-object input.
 */
export function extractEditableFields(body: unknown): EditableFossilData {
  if (!body || typeof body !== 'object') return {};
  const result: Record<string, unknown> = {};
  for (const field of EDITABLE_FOSSIL_FIELDS) {
    if (field in (body as Record<string, unknown>)) {
      result[field] = (body as Record<string, unknown>)[field];
    }
  }
  return result as EditableFossilData;
}

/**
 * Throws when a fossil's status is not PENDIENTE.
 *
 * Spec: design.md → Data Flow: Expert Edit (R9) — the fossil MUST
 * remain in PENDIENTE status after editing. Edits on APROBADO or
 * RECHAZADO fossils are rejected because the validation has already
 * been recorded (and possibly acted upon).
 *
 * Pure — no side effects, no mocks needed.
 */
export function assertFossilEditable(
  status: ApprovalStatus,
): asserts status is typeof ApprovalStatus.PENDIENTE {
  if (status !== ApprovalStatus.PENDIENTE) {
    throw new Error('Solo se pueden editar fósiles en estado PENDIENTE');
  }
}

/**
 * Update a PENDIENTE fossil's editable fields. Throws when:
 *   - the fossil does not exist → Error('Fósil no encontrado')
 *   - the fossil is not PENDIENTE → Error('Solo se pueden editar ...')
 *
 * The status field is NEVER written — only the fields passed in `data`,
 * which the caller is expected to have whitelisted via
 * `extractEditableFields`. The data parameter is typed as `any` to match
 * the existing `updateFossil` pattern; the whitelist is enforced upstream
 * and verified by `tests/expert-controller-edit.test.ts` ("strips
 * non-editable fields").
 */
export const updateFossilByExpert = async (
  id: string,
  data: EditableFossilData,
) => {
  const fossil = await prisma.fossilRecord.findUnique({ where: { id } });
  if (!fossil) {
    throw new Error('Fósil no encontrado');
  }
  assertFossilEditable(fossil.status);
  return await prisma.fossilRecord.update({
    where: { id },
    data: data as any,
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      fossilTypeModel: true,
      materialTypeModel: true,
      placeTypeModel: true,
      buildingRelationModel: true,
    },
  });
};
