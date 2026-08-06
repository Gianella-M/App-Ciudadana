import bcrypt from 'bcrypt';
import prisma from '../config/database';
import { generateToken } from '../utils/jwt';
import { UserRole } from '@prisma/client';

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

export const registerUser = async (email: string, password: string, firstName: string, lastName: string, birthDate?: string, phone?: string, role: UserRole = 'CIUDADANO') => {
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
      ...(phone && { phone }),
      role,
    },
  });

  const token = generateToken({ userId: user.id, email: user.email, role: user.role });

  return {
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      birthDate: user.birthDate,
      phone: user.phone,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
    token,
    refreshToken: token, // Simplificado para este proyecto
  };
};

export const loginUser = async (email: string, password: string) => {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new Error('Credenciales inválidas');
  }

  const isValidPassword = await bcrypt.compare(password, user.password);
  if (!isValidPassword) {
    throw new Error('Credenciales inválidas');
  }

  if (!user.isActive) {
    throw new Error('Tu cuenta se encuentra desactivada. Contacta al administrador.');
  }

  const token = generateToken({ userId: user.id, email: user.email, role: user.role });

  return {
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      birthDate: user.birthDate,
      phone: user.phone,
      isActive: user.isActive,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
    token,
    refreshToken: token,
  };
};

export const getUserProfile = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      birthDate: true,
      phone: true,
      avatar: true,
      isActive: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new Error('Usuario no encontrado');
  }

  return user;
};

export const updateUserProfile = async (userId: string, data: { firstName?: string; lastName?: string; birthDate?: string | null | undefined; phone?: string; avatar?: string }) => {
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(data.firstName && { firstName: data.firstName }),
      ...(data.lastName && { lastName: data.lastName }),
      ...(data.birthDate !== undefined && { 
        birthDate: data.birthDate ? new Date(data.birthDate) : null 
      }),
      ...(data.phone && { phone: data.phone }),
      ...(data.avatar && { avatar: data.avatar }),
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      birthDate: true,
      phone: true,
      avatar: true,
      isActive: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return user;
};

export const changePassword = async (userId: string, currentPassword: string, newPassword: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new Error('Usuario no encontrado');
  }

  const isValidPassword = await bcrypt.compare(currentPassword, user.password);
  if (!isValidPassword) {
    throw new Error('La contraseña actual es incorrecta');
  }

  validatePassword(newPassword);

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
  });

  return { success: true };
};
