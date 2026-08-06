import api from './api';
import { AuthResponse, LoginCredentials, RegisterData, User } from '../types';

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>('/auth/login', credentials);
    return response.data;
  },

  async register(data: RegisterData): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>('/auth/register', data);
    return response.data;
  },

  async logout(): Promise<void> {
    // Logout is handled client-side by removing tokens
    // No backend endpoint needed
  },

  async getProfile(): Promise<User> {
    const response = await api.get<{ success: boolean; data: User }>('/auth/profile');
    return response.data.data;
  },

  async updateProfile(data: { firstName: string; lastName: string; birthDate?: string; phone?: string; avatar?: string }): Promise<User> {
    const response = await api.put<{ success: boolean; data: User }>('/auth/profile', data);
    return response.data.data;
  },

  async changePassword(data: { currentPassword: string; newPassword: string }): Promise<{ success: boolean }> {
    const response = await api.post<{ success: boolean; data: { success: boolean } }>('/auth/change-password', data);
    return response.data.data;
  },
};
