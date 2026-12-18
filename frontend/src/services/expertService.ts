import api from './api';
import { ExpertObservation, FossilRecord } from '../types';

/**
 * WU4 expert service — front-end of the expert validation panel.
 *
 * Contract changes from WU3 baseline:
 *   - Body field renamed from `observations` to `comment` (matches the
 *     Prisma `Validation` model and the WU2/WU3 backend contract).
 *   - Added `getStats()` — server-side count of pending/approved/rejected
 *     fossils. Unwraps the standard `{ success, data }` envelope to a
 *     plain `{ pending, approved, rejected }` object.
 *   - Added `editFossil(id, data)` — the WU5 edit page uses this to
 *     PUT updated field values to `/experts/fossils/:id`.
 *   - Added `getFossilById(id)` (WU5) — fetches a single fossil so the
 *     dedicated edit page can pre-fill the form. Unwraps the standard
 *     `{ success, data }` envelope to a plain `FossilRecord`.
 */
export const expertService = {
  async getPendingFossils(): Promise<FossilRecord[]> {
    const response = await api.get<{
      success: boolean;
      data: FossilRecord[];
    }>('/experts/pending');
    return response.data.data;
  },

  async getStats(): Promise<{ pending: number; approved: number; rejected: number }> {
    const response = await api.get<{
      success: boolean;
      data: { pending: number; approved: number; rejected: number };
    }>('/experts/stats');
    return response.data.data;
  },

  async getFossilById(id: string): Promise<FossilRecord> {
    const response = await api.get<{
      success: boolean;
      data: FossilRecord;
    }>(`/experts/fossils/${id}`);
    return response.data.data;
  },

  async approveFossil(id: string, comment?: string): Promise<FossilRecord> {
    const response = await api.put<{
      success: boolean;
      data: FossilRecord;
    }>(`/experts/fossils/${id}/approve`, { comment });
    return response.data.data;
  },

  async rejectFossil(id: string, comment: string): Promise<FossilRecord> {
    const response = await api.put<{
      success: boolean;
      data: FossilRecord;
    }>(`/experts/fossils/${id}/reject`, { comment });
    return response.data.data;
  },

  async editFossil(
    id: string,
    data: Partial<FossilRecord>,
  ): Promise<FossilRecord> {
    const response = await api.put<{
      success: boolean;
      data: FossilRecord;
    }>(`/experts/fossils/${id}`, data);
    return response.data.data;
  },

  /**
   * Expert observations — scientific notes independent of validation.
   * expertId is always resolved server-side from the JWT.
   */
  async createObservation(
    fossilId: string,
    data: { content: string; isPublic?: boolean },
  ): Promise<ExpertObservation> {
    const response = await api.post<{
      success: boolean;
      data: ExpertObservation;
    }>(`/experts/fossils/${fossilId}/observations`, data);
    return response.data.data;
  },

  async updateObservation(
    id: string,
    data: { content?: string; isPublic?: boolean },
  ): Promise<ExpertObservation> {
    const response = await api.put<{
      success: boolean;
      data: ExpertObservation;
    }>(`/experts/observations/${id}`, data);
    return response.data.data;
  },

  async unpublishObservation(id: string): Promise<ExpertObservation> {
    const response = await api.put<{
      success: boolean;
      data: ExpertObservation;
    }>(`/experts/observations/${id}/unpublish`);
    return response.data.data;
  },
};
