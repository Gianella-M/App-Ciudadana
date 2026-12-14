import api from './api';
import { DashboardStats, FossilRecord, PaginatedResponse, User } from '../types';

export interface RejectedFossilsQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  /** ISO date string (YYYY-MM-DD or full ISO). */
  dateFrom?: string;
  /** ISO date string (YYYY-MM-DD or full ISO). */
  dateTo?: string;
}

export const adminService = {
  async getStats(): Promise<DashboardStats> {
    const response = await api.get<{ success: boolean; data: DashboardStats }>('/admin/stats');
    return response.data.data;
  },

  async getRejectedFossils(query: RejectedFossilsQuery = {}): Promise<PaginatedResponse<FossilRecord>> {
    const response = await api.get<{ success: boolean; data: PaginatedResponse<FossilRecord> }>(
      '/admin/fossils/rejected',
      { params: query },
    );
    return response.data.data;
  },

  async getAllUsers(): Promise<User[]> {
    const response = await api.get<{ success: boolean; data: User[] }>('/admin/users');
    return response.data.data;
  },

  async createUser(data: { email: string; password: string; firstName: string; lastName: string; birthDate?: string; phone?: string; role: string }): Promise<User> {
    const response = await api.post<{ success: boolean; data: User }>('/admin/users', data);
    return response.data.data;
  },

  async updateUserRole(userId: string, role: string): Promise<User> {
    const response = await api.put<{ success: boolean; data: User }>(`/admin/users/${userId}/role`, { role });
    return response.data.data;
  },

  async toggleUserActive(userId: string, isActive: boolean): Promise<User> {
    const response = await api.put<{ success: boolean; data: User }>(`/admin/users/${userId}/active`, { isActive });
    return response.data.data;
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
