import prisma from '../config/database';
import { ApprovalStatus, UserRole } from '@prisma/client';

/**
 * ExpertObservation service — scientific observations written by experts
 * about a fossil record.
 *
 * These are NOT validation decisions: they never touch `FossilRecord.status`,
 * `Validation.comment`, or `Validation.reason`. Visibility is controlled by
 * `isPublic`: private observations are only returned to EXPERTO/SUPER_ADMIN.
 *
 * There is intentionally no delete operation — "removing" an observation
 * means setting `isPublic = false`, which preserves the record.
 */

export const OBSERVATION_MAX_LENGTH = 5000;

/** Roles allowed to read private observations. */
const OBSERVATION_STAFF_ROLES: UserRole[] = [UserRole.EXPERTO, UserRole.SUPER_ADMIN];

const OBSERVATION_INCLUDE = {
  expert: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
    },
  },
} as const;

/**
 * Fields a client may change on an existing observation.
 * `fossilId`, `expertId`, and the timestamps are NEVER writable —
 * ownership and dates come from the stored record / Prisma.
 */
export const OBSERVATION_EDITABLE_FIELDS = ['content', 'isPublic'] as const;

export type ObservationEditableField = (typeof OBSERVATION_EDITABLE_FIELDS)[number];
export type ObservationEditableData = Partial<{
  [K in ObservationEditableField]: unknown;
}>;

/**
 * Whitelist editable fields from a request body. Defensive against
 * null/undefined/non-object input — same pattern as
 * `extractEditableFields` / `extractCitizenEditableFields`.
 */
export function extractObservationEditableFields(
  body: unknown,
): ObservationEditableData {
  if (!body || typeof body !== 'object') return {};
  const result: Record<string, unknown> = {};
  for (const field of OBSERVATION_EDITABLE_FIELDS) {
    if (field in (body as Record<string, unknown>)) {
      result[field] = (body as Record<string, unknown>)[field];
    }
  }
  return result as ObservationEditableData;
}

/**
 * Throws when observation content is missing, empty, or too long.
 * Pure — no side effects.
 */
export function assertObservationContent(content: unknown): asserts content is string {
  if (typeof content !== 'string' || content.trim() === '') {
    throw new Error('El contenido de la observación es obligatorio');
  }
  if (content.length > OBSERVATION_MAX_LENGTH) {
    throw new Error(
      `El contenido de la observación no puede superar los ${OBSERVATION_MAX_LENGTH} caracteres`,
    );
  }
}

/**
 * Throws when the actor may not modify the observation.
 * Rule: the author always can; SUPER_ADMIN can modify any observation;
 * any other role (including OPERADOR and CIUDADANO) cannot.
 */
export function assertCanModifyObservation(
  observation: { expertId: string },
  actor: { userId: string; role?: UserRole },
): void {
  const isAdmin = actor.role === UserRole.SUPER_ADMIN;
  const isAuthorExpert =
    actor.role === UserRole.EXPERTO && observation.expertId === actor.userId;
  if (!isAdmin && !isAuthorExpert) {
    throw new ObservationForbiddenError(
      'No tenés permisos para modificar esta observación',
    );
  }
}

export class ObservationForbiddenError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ObservationForbiddenError';
  }
}

/**
 * Observations of a fossil, oldest first (chronological reading).
 *
 * `viewerRole` decides visibility:
 *   - EXPERTO / SUPER_ADMIN → all observations (public + private)
 *   - anyone else (anonymous, CIUDADANO, OPERADOR) → only isPublic
 *
 * The expert relation is selected WITHOUT email — the public endpoint
 * must never leak account data.
 */
export interface ObservationViewer {
  userId?: string;
  role?: UserRole;
}

export const getFossilObservations = async (
  fossilId: string,
  viewer?: ObservationViewer,
) => {
  const fossil = await prisma.fossilRecord.findUnique({
    where: { id: fossilId },
    select: { id: true, status: true, userId: true },
  });
  if (!fossil) {
    throw new Error('Fósil no encontrado');
  }

  // Same visibility rule as GET /fossils/:id: rejected fossils are only
  // visible to their owner and to staff — otherwise 404 so the record's
  // existence is not revealed through the observations endpoint.
  const viewerRole = viewer?.role;
  if (fossil.status === ApprovalStatus.RECHAZADO) {
    const isStaff = !!viewerRole && OBSERVATION_STAFF_ROLES.includes(viewerRole);
    const isOwner = !!viewer?.userId && fossil.userId === viewer.userId;
    if (!isStaff && !isOwner) {
      throw new Error('Fósil no encontrado');
    }
  }

  const canSeePrivate = !!viewerRole && OBSERVATION_STAFF_ROLES.includes(viewerRole);
  return await prisma.expertObservation.findMany({
    where: {
      fossilId,
      ...(canSeePrivate ? {} : { isPublic: true }),
    },
    orderBy: { createdAt: 'asc' },
    include: OBSERVATION_INCLUDE,
  });
};

/**
 * Create an observation authored by the authenticated expert.
 * `expertId` comes from the JWT — never from the request body.
 * Allowed on fossils in ANY status: observations do not affect
 * approval state.
 */
export const createObservation = async (
  fossilId: string,
  expertId: string,
  data: { content?: unknown; isPublic?: unknown },
) => {
  assertObservationContent(data.content);

  const fossil = await prisma.fossilRecord.findUnique({
    where: { id: fossilId },
    select: { id: true },
  });
  if (!fossil) {
    throw new Error('Fósil no encontrado');
  }

  return await prisma.expertObservation.create({
    data: {
      fossilId,
      expertId,
      content: (data.content as string).trim(),
      isPublic: typeof data.isPublic === 'boolean' ? data.isPublic : true,
    },
    include: OBSERVATION_INCLUDE,
  });
};

/**
 * Edit an existing observation (content and/or isPublic).
 * Ownership rule enforced by `assertCanModifyObservation`.
 * `updatedAt` is bumped automatically by Prisma (@updatedAt) — no new
 * record is created, preserving the "no versioning" decision.
 */
export const updateObservation = async (
  id: string,
  actor: { userId: string; role?: UserRole },
  body: unknown,
) => {
  const observation = await prisma.expertObservation.findUnique({
    where: { id },
  });
  if (!observation) {
    throw new Error('Observación no encontrada');
  }
  assertCanModifyObservation(observation, actor);

  const data = extractObservationEditableFields(body);
  if ('content' in data) {
    assertObservationContent(data.content);
    (data as Record<string, unknown>).content = (data.content as string).trim();
  }

  return await prisma.expertObservation.update({
    where: { id },
    data: data as any,
    include: OBSERVATION_INCLUDE,
  });
};

/**
 * Unpublish an observation: sets `isPublic = false` while keeping the
 * record. Same ownership rule as `updateObservation`. There is no
 * physical delete by design.
 */
export const unpublishObservation = async (
  id: string,
  actor: { userId: string; role?: UserRole },
) => {
  const observation = await prisma.expertObservation.findUnique({
    where: { id },
  });
  if (!observation) {
    throw new Error('Observación no encontrada');
  }
  assertCanModifyObservation(observation, actor);

  return await prisma.expertObservation.update({
    where: { id },
    data: { isPublic: false },
    include: OBSERVATION_INCLUDE,
  });
};
