import prisma from '../config/database';
import { ApprovalStatus, UserRole } from '@prisma/client';
import bcrypt from 'bcrypt';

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
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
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
