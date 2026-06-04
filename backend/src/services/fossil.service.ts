import prisma from '../config/database';
import { ApprovalStatus } from '@prisma/client';

export const createFossil = async (userId: string, data: any, imagePaths: string[]) => {
  return await prisma.fossilRecord.create({
    data: {
      userId,
      ...data,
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
          name: true,
          email: true,
        },
      },
      images: {
        orderBy: { order: 'asc' },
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
          images: true,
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
      images: true,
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
      images: true,
    },
  });
};

export const getMyFossils = async (userId: string) => {
  return await prisma.fossilRecord.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    include: {
      images: true,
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
          name: true,
          email: true,
        },
      },
      images: true,
    },
  });
};

export const deleteFossil = async (id: string) => {
  await prisma.fossilRecord.delete({
    where: { id },
  });
};

export const approveFossil = async (id: string, observations?: string) => {
  return await prisma.fossilRecord.update({
    where: { id },
    data: {
      status: ApprovalStatus.APROBADO,
      expertObservations: observations,
    },
  });
};

export const rejectFossil = async (id: string, observations: string) => {
  return await prisma.fossilRecord.update({
    where: { id },
    data: {
      status: ApprovalStatus.RECHAZADO,
      expertObservations: observations,
    },
  });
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
