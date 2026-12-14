import prisma from '../config/database';
import { ApprovalStatus, UserRole } from '@prisma/client';
import bcrypt from 'bcrypt';

// =====================================================================
// Rejected fossils — read-only listing for the SUPER_ADMIN dashboard
// =====================================================================

export interface RejectedFossilsParams {
  page: number;
  pageSize: number;
  search?: string;
  dateFrom?: Date;
  dateTo?: Date;
}

/**
 * Fields the free-text search can match against. Kept as a const so the
 * whitelist is explicit and easy to audit.
 */
export const REJECTED_SEARCH_FIELDS = [
  'title',
  'description',
  'address',
  'city',
  'province',
  'comments',
] as const;

/**
 * Build the Prisma `where` clause for the rejected-fossils listing.
 * Pure — no side effects, easy to unit-test.
 *
 * - `status` is always RECHAZADO (the endpoint is scoped to rejections).
 * - `search` becomes an OR over the whitelisted text fields
 *   (case-insensitive contains).
 * - `dateFrom`/`dateTo` filter on the rejection date, which lives in
 *   `Validation.validatedAt` — so the filter targets the latest
 *   RECHAZADO validation via `validations.some`.
 */
export function buildRejectedFossilsWhere(
  params: Pick<RejectedFossilsParams, 'search' | 'dateFrom' | 'dateTo'>,
): Record<string, unknown> {
  const where: Record<string, unknown> = {
    status: ApprovalStatus.RECHAZADO,
  };

  const search = params.search?.trim();
  if (search) {
    where.OR = REJECTED_SEARCH_FIELDS.map((field) => ({
      [field]: { contains: search, mode: 'insensitive' },
    }));
  }

  const validatedAt: Record<string, Date> = {};
  if (params.dateFrom) validatedAt.gte = params.dateFrom;
  if (params.dateTo) validatedAt.lte = params.dateTo;
  if (Object.keys(validatedAt).length > 0) {
    where.validations = {
      some: {
        status: ApprovalStatus.RECHAZADO,
        validatedAt,
      },
    };
  }

  return where;
}

/**
 * Pick the Validation record that corresponds to the CURRENT rejection.
 *
 * `validations` is expected to be ordered by `validatedAt` DESC (the
 * service orders it that way), so the first entry with status RECHAZADO
 * is the most recent rejection. Returns null when the fossil has no
 * rejection record — the endpoint must still return those fossils so
 * the UI can show "sin información de rechazo".
 */
export function pickRejectionValidation<T extends { status: ApprovalStatus }>(
  validations: T[] | undefined | null,
): T | null {
  if (!validations || validations.length === 0) return null;
  return validations.find((v) => v.status === ApprovalStatus.RECHAZADO) ?? null;
}

/**
 * Paginated list of fossils whose current status is RECHAZADO.
 *
 * Ordering note: Prisma cannot order a parent record by an aggregate of
 * its to-many `validations` relation, so the DB-level ordering uses
 * `updatedAt` DESC (which is set when the rejection flips the status).
 * Within each returned fossil, `validations` is ordered by
 * `validatedAt` DESC and `rejection` holds the matching record (or
 * null when none exists).
 */
export const getRejectedFossils = async (params: RejectedFossilsParams) => {
  const { page, pageSize, search, dateFrom, dateTo } = params;
  const skip = (page - 1) * pageSize;
  const where = buildRejectedFossilsWhere({ search, dateFrom, dateTo });

  const include = {
    user: {
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
      },
    },
    images: {
      orderBy: { order: 'asc' as const },
    },
    fossilTypeModel: true,
    materialTypeModel: true,
    placeTypeModel: true,
    buildingRelationModel: true,
    validations: {
      orderBy: { validatedAt: 'desc' as const },
      include: {
        expert: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    },
  };

  const [data, total] = await Promise.all([
    prisma.fossilRecord.findMany({
      where: where as any,
      skip,
      take: pageSize,
      orderBy: { updatedAt: 'desc' },
      include,
    }),
    prisma.fossilRecord.count({ where: where as any }),
  ]);

  return {
    data: data.map((fossil) => ({
      ...fossil,
      rejection: pickRejectionValidation(fossil.validations),
    })),
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
};

const validatePassword = (password: string): void => {
  if (password.length < 8) {
    throw new Error('La contraseña debe tener al menos 8 caracteres');
  }
  if (!/[A-Z]/.test(password)) {
    throw new Error('La contraseña debe tener al menos una letra mayúscula');
  }
  if (!/[a-z]/.test(password)) {
    throw new Error('La contraseña debe tener al menos una letra minúscula');
  }
  if (!/[0-9]/.test(password)) {
    throw new Error('La contraseña debe tener al menos un número');
  }
};

export const getStats = async () => {
  const [totalFossils, pendingFossils, approvedFossils, rejectedFossils, totalUsers, recentFossils] =
    await Promise.all([
      prisma.fossilRecord.count(),
      prisma.fossilRecord.count({ where: { status: ApprovalStatus.PENDIENTE } }),
      prisma.fossilRecord.count({ where: { status: ApprovalStatus.APROBADO } }),
      prisma.fossilRecord.count({ where: { status: ApprovalStatus.RECHAZADO } }),
      prisma.user.count(),
      prisma.fossilRecord.findMany({
        take: 8,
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
          images: {
            orderBy: { order: 'asc' as const },
          },
          fossilTypeModel: true,
          materialTypeModel: true,
          placeTypeModel: true,
          buildingRelationModel: true,
          validations: {
            orderBy: { validatedAt: 'desc' as const },
            include: {
              expert: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
        },
      }),
    ]);

  return {
    totalFossils,
    pendingFossils,
    approvedFossils,
    rejectedFossils,
    totalUsers,
    recentFossils,
  };
};

export const getAllUsers = async () => {
  return await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });
};

export const updateUserRole = async (userId: string, role: UserRole) => {
  return await prisma.user.update({
    where: { id: userId },
    data: { role },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });
};

export const toggleUserActive = async (userId: string, isActive: boolean) => {
  return await prisma.user.update({
    where: { id: userId },
    data: { isActive },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });
};

export const createUser = async (email: string, password: string, firstName: string, lastName: string, birthDate?: string, phone?: string, role: UserRole = 'CIUDADANO') => {
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    throw new Error('El email ya está registrado');
  }

  validatePassword(password);

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      firstName,
      lastName,
      ...(birthDate && { birthDate: new Date(birthDate) }),
      ...(phone && { phone: phone }),
      role,
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      birthDate: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return user;
};
