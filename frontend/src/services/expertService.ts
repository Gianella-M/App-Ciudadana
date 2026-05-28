import api from './api';
import { FossilRecord } from '../types';

export const expertService = {
  async getPendingFossils(): Promise<FossilRecord[]> {
    const response = await api.get<FossilRecord[]>('/experts/pending');
    return response.data;
  },

  async approveFossil(id: string, observations?: string): Promise<FossilRecord> {
    const response = await api.put<FossilRecord>(`/experts/fossils/${id}/approve`, {
      observations,
    });
    return response.data;
  },

  async rejectFossil(id: string, observations: string): Promise<FossilRecord> {
    const response = await api.put<FossilRecord>(`/experts/fossils/${id}/reject`, {
      observations,
    });
    return response.data;
  },
};
