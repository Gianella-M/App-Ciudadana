import { Request, Response } from 'express';
import * as adminService from '../services/admin.service';

export const getStats = async (req: Request, res: Response) => {
  try {
    const stats = await adminService.getStats();
    res.json({ success: true, data: stats });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const users = await adminService.getAllUsers();
    res.json({ success: true, data: users });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateUserRole = async (req: Request, res: Response) => {
  try {
    const { role } = req.body;
    const user = await adminService.updateUserRole(req.params.id, role);
    res.json({ success: true, data: user });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const toggleUserActive = async (req: Request, res: Response) => {
  try {
    const { isActive } = req.body;
    const user = await adminService.toggleUserActive(req.params.id, isActive);
    res.json({ success: true, data: user });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const getRejectedFossils = async (req: Request, res: Response) => {
  try {
    const rawPage = req.query.page;
    const rawPageSize = req.query.pageSize;
    const page = rawPage === undefined ? 1 : Number(rawPage);
    const pageSize = rawPageSize === undefined ? 10 : Number(rawPageSize);

    if (!Number.isInteger(page) || page < 1) {
      return res.status(400).json({ success: false, message: 'Parámetro page inválido' });
    }
    if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
      return res.status(400).json({ success: false, message: 'Parámetro pageSize inválido (1-100)' });
    }

    const rawSearch = req.query.search;
    const search =
      typeof rawSearch === 'string' && rawSearch.trim() !== ''
        ? rawSearch.trim()
        : undefined;

    const parseDate = (value: unknown): Date | undefined | null => {
      if (value === undefined) return undefined;
      if (typeof value !== 'string' || value.trim() === '') return null;
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? null : date;
    };

    const dateFrom = parseDate(req.query.dateFrom);
    const dateTo = parseDate(req.query.dateTo);
    if (dateFrom === null || dateTo === null) {
      return res.status(400).json({ success: false, message: 'Parámetro de fecha inválido' });
    }
    if (dateFrom && dateTo && dateFrom > dateTo) {
      return res.status(400).json({ success: false, message: 'dateFrom no puede ser posterior a dateTo' });
    }

    const result = await adminService.getRejectedFossils({
      page,
      pageSize,
      search,
      dateFrom,
      dateTo,
    });
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createUser = async (req: Request, res: Response) => {
  try {
    const { email, password, firstName, lastName, birthDate, phone, role } = req.body;
    const user = await adminService.createUser(email, password, firstName, lastName, birthDate, phone, role);
    res.json({ success: true, data: user });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};
