import api from './api';
import { ExpertObservation, FossilRecord, PaginatedResponse } from '../types';

export const fossilService = {
  /**
   * Envía un FormData al backend. El caller es responsable de:
   *  - Construir el FormData con los campos del formulario.
   *  - Agregar los archivos bajo el campo `images` (múltiple): `files.forEach(f => formData.append('images', f))`.
   */
  async createFossil(formData: FormData): Promise<FossilRecord> {
    const response = await api.post<{ success: boolean; data: FossilRecord }>('/fossils', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data.data;
  },

  async getFossils(page = 1, pageSize = 10): Promise<PaginatedResponse<FossilRecord>> {
    const response = await api.get<{ success: boolean; data: PaginatedResponse<FossilRecord> }>('/fossils', {
      params: { page, pageSize },
    });
    return response.data.data;
  },

  async getFossilById(id: string): Promise<FossilRecord> {
    const response = await api.get<{ success: boolean; data: FossilRecord }>(`/fossils/${id}`);
    return response.data.data;
  },

  async getApprovedFossils(): Promise<FossilRecord[]> {
    const response = await api.get<{ success: boolean; data: FossilRecord[] }>('/fossils/approved');
    return response.data.data;
  },

  async updateFossil(id: string, data: Partial<FossilRecord>): Promise<FossilRecord> {
    const response = await api.put<{ success: boolean; data: FossilRecord }>(`/fossils/${id}`, data);
    return response.data.data;
  },

  async deleteFossil(id: string): Promise<void> {
    await api.delete(`/fossils/${id}`);
  },

  async getMyFossils(): Promise<FossilRecord[]> {
    const response = await api.get<{ success: boolean; data: FossilRecord[] }>('/fossils/my');
    return response.data.data;
  },

  /**
   * Expert observations of a fossil, oldest first. Public/private
   * filtering is resolved server-side from the caller's role: staff
   * (EXPERTO/SUPER_ADMIN) receive all records, everyone else only
   * `isPublic = true`.
   */
  async getFossilObservations(fossilId: string): Promise<ExpertObservation[]> {
    const response = await api.get<{ success: boolean; data: ExpertObservation[] }>(
      `/fossils/${fossilId}/observations`,
    );
    return response.data.data;
  },
};
