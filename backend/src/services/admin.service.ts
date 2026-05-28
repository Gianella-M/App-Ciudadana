import prisma from '../config/database';
import { ApprovalStatus, UserRole } from '@prisma/client';

export const getStats = async () => {
  const [totalFossils, pendingFossils, approvedFossils, rejectedFossils, totalUsers, recentFossils] =
    await Promise.all([
      prisma.fossilRecord.count(),
      prisma.fossilRecord.count({ where: { status: ApprovalStatus.PENDIENTE } }),
      prisma.fossilRecord.count({ where: { status: ApprovalStatus.APROBADO } }),
      prisma.fossilRecord.count({ where: { status: ApprovalStatus.RECHAZADO } }),
      prisma.user.count(),
      prisma.fossilRecord.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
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
      name: true,
      role: true,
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
      name: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  });
};
