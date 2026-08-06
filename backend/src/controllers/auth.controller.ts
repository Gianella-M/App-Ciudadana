import { Request, Response } from 'express';
import { registerUser, loginUser, getUserProfile, updateUserProfile, changePassword } from '../services/auth.service';
import { UserRole } from '@prisma/client';

export const register = async (req: Request, res: Response) => {
  try {
    const { email, password, firstName, lastName, birthDate, phone, role } = req.body;
    const result = await registerUser(email, password, firstName, lastName, birthDate, phone, role as UserRole);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    const result = await loginUser(email, password);
    res.json(result);
  } catch (error: any) {
    res.status(401).json({ success: false, message: error.message });
  }
};

export const getProfile = async (req: any, res: Response) => {
  try {
    const user = await getUserProfile(req.userId);
    res.json({ success: true, data: user });
  } catch (error: any) {
    res.status(404).json({ success: false, message: error.message });
  }
};

export const updateProfile = async (req: any, res: Response) => {
  try {
    const { firstName, lastName, birthDate, phone, avatar } = req.body;
    const user = await updateUserProfile(req.userId, { firstName, lastName, birthDate, phone, avatar });
    res.json({ success: true, data: user });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const changePasswordController = async (req: any, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const result = await changePassword(req.userId, currentPassword, newPassword);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};
