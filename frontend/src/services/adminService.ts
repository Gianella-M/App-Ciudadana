import api from './api';
import { DashboardStats, User } from '../types';

export const adminService = {
  async getStats(): Promise<DashboardStats> {
    const response = await api.get<DashboardStats>('/admin/stats');
    return response.data;
  },

  async getAllUsers(): Promise<User[]> {
    const response = await api.get<User[]>('/admin/users');
    return response.data;
  },

  async backupDatabase(): Promise<Blob> {
    const response = await api.post('/admin/backup', {}, { responseType: 'blob' });
    return response.data;
  },

  async restoreDatabase(file: File): Promise<void> {
    const formData = new FormData();
    formData.append('backup', file);
    await api.post('/admin/restore', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};
